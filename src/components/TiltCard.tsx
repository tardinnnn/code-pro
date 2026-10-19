import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

/** Card com 3D tilt suavizado por lerp conforme a posição do ponteiro. */
export function TiltCard({ to, children }: { to: string; children: React.ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const cur = useRef({ x: 0, y: 0 });

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      cur.current.x += (target.current.x - cur.current.x) * 0.12;
      cur.current.y += (target.current.y - cur.current.y) * 0.12;
      if (ref.current)
        ref.current.style.transform = `perspective(700px) rotateX(${cur.current.y}deg) rotateY(${cur.current.x}deg) translateZ(0)`;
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
        target.current.x = ((e.clientX - r.left) / r.width - 0.5) * 18;
        target.current.y = -((e.clientY - r.top) / r.height - 0.5) * 18;
      }}
      onPointerLeave={() => (target.current = { x: 0, y: 0 })}
      className="group block rounded-xl border border-primary/40 bg-card/50 p-5 shadow-[0_0_30px_-8px_var(--color-primary)] backdrop-blur-md transition-colors hover:border-primary will-change-transform"
    >
      {children}
    </Link>
  );
}
