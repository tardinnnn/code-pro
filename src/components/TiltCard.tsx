import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

/** Card com 3D tilt intenso + brilho que segue o ponteiro, suavizado por lerp. */
export function TiltCard({ to, children, className = "" }: { to: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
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
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        target.current = { x: (px - 0.5) * 34, y: -(py - 0.5) * 34, gx: px * 100, gy: py * 100, s: 1.06 };
      }}
      onPointerLeave={() => (target.current = { x: 0, y: 0, gx: 50, gy: 50, s: 1 })}
      style={{ transformStyle: "preserve-3d" }}
      className={`group relative block overflow-hidden rounded-2xl border-2 border-primary/60 bg-card/90 p-5 shadow-[0_0_40px_-6px_var(--color-primary)] backdrop-blur-md transition-colors will-change-transform hover:border-primary ${className}`}
    >
      <div ref={glare} className="pointer-events-none absolute inset-0" />
      <div className="relative" style={{ transform: "translateZ(40px)" }}>{children}</div>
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
