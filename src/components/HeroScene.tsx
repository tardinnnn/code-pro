import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

// O @react-three/fiber v9 ainda cria THREE.Clock internamente e o three
// >=0.186 emite um warning de depreciação a cada Canvas montado. Filtra só
// essa mensagem conhecida da biblioteca (outros warnings passam intactos)
// até o fiber migrar para THREE.Timer.
const _origWarn = console.warn;
console.warn = (...args: unknown[]) => {
  if (typeof args[0] === "string" && args[0].includes("THREE.Clock")) return;
  _origWarn(...args);
};

const CYAN = "#3ee6c4";
const VIOLET = "#8b6cff";

const SNIPPETS = [
  ["function analyze(src) {", "  const ast = parse(src);", "  return scan(ast, rules);", "}", "", "export default analyze;"],
  ["const repo = await gh.create({", "  name, private: true,", "});", "await push(repo, files);", "console.log('ok');"],
  ["if (user && token) {", "  session.refresh();", "}", "for (const f of files) {", "  report.add(check(f));", "}"],
  ["import { z } from 'zod';", "const Schema = z.object({", "  email: z.string().email(),", "});", "type T = z.infer<typeof S>;"],
];

function codeTexture(lines: string[], seed: number) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 320;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 512, 320);
  g.font = "22px JetBrains Mono, monospace";
  const palette = [CYAN, "#9fb3c8", VIOLET, "#6ee7b7"];
  lines.forEach((l, i) => {
    g.fillStyle = palette[(i + seed) % palette.length];
    g.globalAlpha = 0.85;
    g.fillText(l, 16, 40 + i * 44);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function CodePanels() {
  const panels = useMemo(() => {
    const arr: { pos: [number, number, number]; rot: number; tex: THREE.Texture }[] = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 9 + (i % 3) * 2.5;
      arr.push({
        pos: [Math.cos(a) * r, ((i * 37) % 9) - 4.5, Math.sin(a) * r],
        rot: -a + Math.PI / 2,
        tex: codeTexture(SNIPPETS[i % SNIPPETS.length], i),
      });
    }
    return arr;
  }, []);
  return (
    <>
      {panels.map((p, i) => (
        <mesh key={i} position={p.pos} rotation-y={p.rot}>
          <planeGeometry args={[4, 2.5]} />
          <meshBasicMaterial map={p.tex} transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}

function Network() {
  const { points, lines } = useMemo(() => {
    const n = 160;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < n; i++) {
      pts.push(new THREE.Vector3((Math.random() - 0.5) * 28, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 28));
    }
    const pos = new Float32Array(n * 3);
    pts.forEach((p, i) => p.toArray(pos, i * 3));
    const seg: number[] = [];
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        if (pts[i].distanceTo(pts[j]) < 3.6) seg.push(...pts[i].toArray(), ...pts[j].toArray());
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(seg), 3));
    return { points: pg, lines: lg };
  }, []);
  return (
    <>
      <points geometry={points}>
        <pointsMaterial color={CYAN} size={0.12} sizeAttenuation transparent opacity={0.9} />
      </points>
      <lineSegments geometry={lines}>
        <lineBasicMaterial color={CYAN} transparent opacity={0.18} />
      </lineSegments>
    </>
  );
}

function DotWave() {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const n = 2400;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 * 6;
      const r = 4 + (i % 40) * 0.04;
      pos.set([Math.cos(a) * r, 0, Math.sin(a) * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  useFrame(({ clock }) => {
    const p = geo.attributes.position as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, Math.sin(Math.atan2(z, x) * 3 + t) * 0.5);
    }
    p.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo} position={[3, 0, 0]} rotation-x={0.35}>
      <pointsMaterial color={CYAN} size={0.03} transparent opacity={0.55} />
    </points>
  );
}

function Rig() {
  const group = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const mouse = useRef({ x: 0, y: 0 });
  const smooth = useRef({ x: 0, y: 0, scroll: 0, angle: 0, boost: 0, lastY: 0 });

  useMemo(() => {
    window.addEventListener("pointermove", (e) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    });
  }, []);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const k = 1 - Math.exp(-4 * dt); // lerp factor
    const s = smooth.current;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = window.scrollY / max;
    s.x += (mouse.current.x - s.x) * k;
    s.y += (mouse.current.y - s.y) * k;
    s.scroll += (progress - s.scroll) * (1 - Math.exp(-2.5 * dt)); // inertia
    // giro contínuo + impulso proporcional à velocidade do scroll
    const vel = Math.abs(window.scrollY - s.lastY) / Math.max(dt, 0.001);
    s.lastY = window.scrollY;
    s.boost += (Math.min(vel / 400, 6) - s.boost) * (1 - Math.exp(-3 * dt));
    s.angle += dt * (0.12 + s.boost * 0.9);
    if (group.current) {
      group.current.rotation.y = s.angle + s.scroll * Math.PI * 2 + s.x * 0.15;
      group.current.rotation.x = Math.sin(s.scroll * Math.PI) * 0.35 + s.y * 0.08;
    }
    camera.position.x = s.x * 1.2;
    camera.position.y = -s.y * 0.8;
    camera.lookAt(0, 0, 0);
  });

  return (
    <group ref={group}>
      <Network />
      <CodePanels />
      <DotWave />
    </group>
  );
}

export default function HeroScene() {
  // Com prefers-reduced-motion: renderiza um frame estático e para o loop
  // (sem animação contínua de WebGL; economia de bateria/CPU no mobile).
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <Canvas
      dpr={reducedMotion ? 1 : [1, 1.75]}
      frameloop={reducedMotion ? "never" : "always"}
      camera={{ position: [0, 0, 14], fov: 55 }}
    >
      <color attach="background" args={["#0b1018"]} />
      <fog attach="fog" args={["#0b1018", 10, 30]} />
      <Rig />
    </Canvas>
  );
}
