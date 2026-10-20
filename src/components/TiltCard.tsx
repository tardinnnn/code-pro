import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

/** Card com 3D tilt intenso + brilho que segue o ponteiro, suavizado por lerp. */
export function TiltCard({ to, children, className = "" }: { to: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const navigate = useNavigate();
  const glare = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0, gx: 50, gy: 50, s: 1 });
  const cur = useRef({ x: 0, y: 0, gx: 50, gy: 50, s: 1 });

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const c = cur.current, t = target.current;
      c.x += (t.x - c.x) * 0.14;
      c.y += (t.y - c.y) * 0.14;
      c.gx += (t.gx - c.gx) * 0.14;
      c.gy += (t.gy - c.gy) * 0.14;
      c.s += (t.s - c.s) * 0.14;
      if (ref.current)
        ref.current.style.transform = `perspective(600px) rotateX(${c.y}deg) rotateY(${c.x}deg) scale(${c.s})`;
      if (glare.current)
        glare.current.style.background = `radial-gradient(circle at ${c.gx}% ${c.gy}%, color-mix(in oklab, var(--color-primary) 35%, transparent), transparent 60%)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <Link
      ref={ref}
      to={to}
      preload="render"
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        target.current = { x: (px - 0.5) * 34, y: -(py - 0.5) * 34, gx: px * 100, gy: py * 100, s: 1.06 };
      }}
      onPointerDown={(e) => { if (e.button === 0 && !e.metaKey && !e.ctrlKey) { e.preventDefault(); navigate({ to }); } }}
      onPointerLeave={() => (target.current = { x: 0, y: 0, gx: 50, gy: 50, s: 1 })}
      style={{ transformStyle: "preserve-3d" }}
      className={`group relative block cursor-pointer select-none overflow-hidden rounded-2xl border-2 border-primary/60 bg-card/90 p-5 shadow-[0_0_40px_-6px_var(--color-primary)] backdrop-blur-md transition-colors will-change-transform hover:border-primary ${className}`}
    >
      <div ref={glare} className="pointer-events-none select-none absolute inset-0" />
      <div className="pointer-events-none relative select-none" style={{ transform: "translateZ(40px)" }}>{children}</div>
    </Link>
  );
}

/** Desloca o conteúdo conforme o mouse na janela (parallax com lerp). */
export function MouseParallax({ depth, children, className = "" }: { depth: number; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = { x: 0, y: 0 }, c = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      t.x = (e.clientX / window.innerWidth) * 2 - 1;
      t.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);
    let raf = 0;
    const loop = () => {
      c.x += (t.x - c.x) * 0.08;
      c.y += (t.y - c.y) * 0.08;
      if (ref.current)
        ref.current.style.transform = `perspective(1000px) translate3d(${c.x * depth}px, ${c.y * depth}px, 0) rotateY(${c.x * depth * 0.25}deg) rotateX(${-c.y * depth * 0.25}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove); };
  }, [depth]);
  return <div ref={ref} className={`will-change-transform ${className}`} style={{ transformStyle: "preserve-3d" }}>{children}</div>;
}

/**
 * Elemento "com vida própria": flutuação contínua (idle) + parallax do mouse,
 * cada um com massa (suavização), profundidade, fase e amplitude próprias.
 */
export function Floating({
  depth = 20, mass = 1, amp = 10, speed = 1, phase = 0, tilt = 4, children, className = "",
}: { depth?: number; mass?: number; amp?: number; speed?: number; phase?: number; tilt?: number; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = { x: 0, y: 0 }, c = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      t.x = (e.clientX / window.innerWidth) * 2 - 1;
      t.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);
    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      const k = 1 - Math.exp((-5 / mass) * dt);
      c.x += (t.x - c.x) * k;
      c.y += (t.y - c.y) * k;
      const s = now / 1000 * speed + phase;
      const fx = Math.sin(s * 0.7) * amp * 0.6;
      const fy = Math.sin(s) * amp;
      const rz = Math.sin(s * 0.5) * tilt * 0.5;
      if (ref.current)
        ref.current.style.transform = `perspective(1000px) translate3d(${c.x * depth + fx}px, ${c.y * depth + fy}px, 0) rotateY(${c.x * tilt + Math.sin(s * 0.6) * tilt}deg) rotateX(${-c.y * tilt + Math.cos(s * 0.8) * tilt * 0.6}deg) rotateZ(${rz}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove); };
  }, [depth, mass, amp, speed, phase, tilt]);
  return <div ref={ref} className={`will-change-transform ${className}`} style={{ transformStyle: "preserve-3d" }}>{children}</div>;
}
