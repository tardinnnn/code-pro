import { useEffect, useRef } from "react";

export type PhysicsBody = {
  depth: number; mass: number; amp: number; speed: number; phase: number; tilt: number;
};

const RESTITUTION = 1.15; // quique forte (impulso extra no choque)
const REPULSION = 3500;   // força do campo
const SPRING = 9;         // retorno à posição de origem
const DAMP = 1.6;         // desaceleração

/**
 * Cartões com física: cada um flutua com parâmetros próprios e, ao se aproximar
 * de outro (distância < soma dos raios), sofre repulsão e colisão elástica.
 */
export function PhysicsTiles({ bodies, render, className = "", itemClassName }: {
  bodies: PhysicsBody[];
  render: (i: number) => React.ReactNode;
  className?: string;
  itemClassName?: (i: number) => string;
}) {
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const inner = useRef<(HTMLDivElement | null)[]>([]);
  // Card sob o ponteiro (e a grade inteira, com o mouse sobre ela) fica
  // ancorado (sem flutuar/ser empurrado): alvo de clique estável — sem isso
  // o movimento entre pointerdown e pointerup faz o clique cair fora do
  // link, cair no vazio ou fugir do cursor, e a navegação se perde.
  const hovered = useRef<number | null>(null);
  const sectionHovered = useRef(false);

  useEffect(() => {
    const n = bodies.length;
    const st = bodies.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, hx: 0, hy: 0, r: 60, w: 120, h: 120 }));
    const measure = () => slots.current.forEach((el, i) => {
      if (!el) return;
      const b = el.getBoundingClientRect();
      st[i].hx = b.left + b.width / 2 + window.scrollX;
      st[i].hy = b.top + b.height / 2;
      st[i].r = Math.min(b.width, b.height) * 0.5;
      st[i].w = b.width; st[i].h = b.height;
    });
    measure();
    const m = { x: 0, y: 0 }, mc = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      m.x = (e.clientX / window.innerWidth) * 2 - 1;
      m.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("resize", measure);
    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.033); last = now;
      const t = now / 1000;
      mc.x += (m.x - mc.x) * (1 - Math.exp(-4 * dt));
      mc.y += (m.y - mc.y) * (1 - Math.exp(-4 * dt));
      // força de mola até o alvo (flutuação + parallax individual)
      for (let i = 0; i < n; i++) {
        // Sob o ponteiro: sem mola — o card congela em casa (alvo estável de clique).
        if (hovered.current === i || sectionHovered.current) continue;
        const b = bodies[i], s = st[i], ph = t * b.speed + b.phase;
        const tx = mc.x * b.depth + Math.sin(ph * 0.7) * b.amp * 1.4;
        const ty = mc.y * b.depth + Math.sin(ph) * b.amp;
        s.vx += ((tx - s.x) * SPRING / b.mass) * dt;
        s.vy += ((ty - s.y) * SPRING / b.mass) * dt;
      }
      // colisão por caixa (sem sobreposição): o choque nasce no primeiro toque
      const GAP = 6;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = st[i], c = st[j];
        const dx = (c.hx + c.x) - (a.hx + a.x), dy = (c.hy + c.y) - (a.hy + a.y);
        const ox = (a.w + c.w) / 2 + GAP - Math.abs(dx);
        const oy = (a.h + c.h) / 2 + GAP - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        const ma = bodies[i].mass, mb = bodies[j].mass, inv = 1 / ma + 1 / mb;
        let nx = 0, ny = 0, pen = 0;
        if (ox < oy) { nx = dx >= 0 ? 1 : -1; pen = ox; } else { ny = dy >= 0 ? 1 : -1; pen = oy; }
        // separação imediata: ninguém invade o espaço do outro
        a.x -= nx * pen * (1 / ma) / inv; a.y -= ny * pen * (1 / ma) / inv;
        c.x += nx * pen * (1 / mb) / inv; c.y += ny * pen * (1 / mb) / inv;
        // campo de repulsão
        const f = REPULSION * (1 + pen / 10);
        a.vx -= (nx * f / ma) * dt; a.vy -= (ny * f / ma) * dt;
        c.vx += (nx * f / mb) * dt; c.vy += (ny * f / mb) * dt;
        // impulso elástico + chute mínimo para todo toque gerar choque visível
        const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
        const jImp = (-(1 + RESTITUTION) * Math.min(rel, 0) + 45) / inv;
        a.vx -= (jImp / ma) * nx; a.vy -= (jImp / ma) * ny;
        c.vx += (jImp / mb) * nx; c.vy += (jImp / mb) * ny;
      }
      for (let i = 0; i < n; i++) {
        const s = st[i], b = bodies[i], k = Math.exp(-DAMP * dt);
        s.vx *= k; s.vy *= k;
        const sp = Math.hypot(s.vx, s.vy); if (sp > 1400) { s.vx *= 1400 / sp; s.vy *= 1400 / sp; }
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (hovered.current === i || sectionHovered.current) {
          // Ancorado: volta pra casa e segura — clique sempre no mesmo lugar.
          s.x *= 0.82; s.y *= 0.82; s.vx *= 0.6; s.vy *= 0.6;
        }
        const el = inner.current[i];
        if (el) {
          const ph = t * b.speed + b.phase;
          const anchored = hovered.current === i || sectionHovered.current;
          // Ancorado: sem rotação temporal/parallax — só a translação indo pra casa.
          const rotY = anchored ? 0 : mc.x * b.tilt + s.vx * 0.04;
          const rotX = anchored ? 0 : -mc.y * b.tilt - s.vy * 0.04;
          const rotZ = anchored ? 0 : Math.sin(ph * 0.5) * b.tilt * 0.5 + s.vx * 0.02;
          el.style.transform = `perspective(1000px) translate3d(${s.x}px, ${s.y}px, 0) rotateY(${rotY}deg) rotateX(${rotX}deg) rotateZ(${rotZ}deg)`;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove); window.removeEventListener("resize", measure); };
  }, [bodies]);

  return (
    <section
      className={className}
      onPointerEnter={() => { sectionHovered.current = true; }}
      onPointerLeave={() => { sectionHovered.current = false; }}
    >
      {bodies.map((_, i) => (
        <div
          key={i}
          ref={(el) => { slots.current[i] = el; }}
          className={itemClassName?.(i)}
          onPointerEnter={() => { hovered.current = i; }}
          onPointerLeave={() => { if (hovered.current === i) hovered.current = null; }}
        >
          <div ref={(el) => { inner.current[i] = el; }} className="will-change-transform" style={{ transformStyle: "preserve-3d" }}>
            {render(i)}
          </div>
        </div>
      ))}
    </section>
  );
}
