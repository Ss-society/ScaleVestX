import React, { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  a: number; // alpha
  tw: number; // twinkle phase
  tws: number; // twinkle speed
};

export function ParticleBackground({
  density = 110,
  maxSpeed = 0.18,
  parallax = 14,
}: {
  density?: number;
  maxSpeed?: number;
  parallax?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d", { alpha: true })!;
    let w = 0;
    let h = 0;
    let dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

    let particles: Particle[] = [];

    // mouse parallax
    let targetPX = 0;
    let targetPY = 0;
    let px = 0;
    let py = 0;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const rand = (min: number, max: number) => min + Math.random() * (max - min);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.floor(rect.width);
      h = Math.floor(rect.height);

      dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.max(40, Math.floor((w * h) / 18000) + Math.floor(density * 0.35));
      particles = new Array(count).fill(null).map(() => ({
        x: rand(0, w),
        y: rand(0, h),
        r: rand(0.9, 2.4),
        vx: rand(-maxSpeed, maxSpeed),
        vy: rand(-maxSpeed, maxSpeed),
        a: rand(0.25, 0.9),
        tw: rand(0, Math.PI * 2),
        tws: rand(0.006, 0.02),
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);

      // smooth parallax
      px += (targetPX - px) * 0.08;
      py += (targetPY - py) * 0.08;

      // particles
      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -10) p.x = w + 10;
          if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10;
          if (p.y > h + 10) p.y = -10;

          p.tw += p.tws;
        }

        const twinkle = prefersReduced ? 1 : 0.72 + 0.28 * Math.sin(p.tw);
        const alpha = p.a * twinkle;

        const ox = (p.x + px) | 0;
        const oy = (p.y + py) | 0;

        ctx.beginPath();
        ctx.arc(ox, oy, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(120, 240, 255, ${Math.min(1, alpha + 0.25)})`;
        ctx.fill();
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) / rect.width; // 0..1
      const my = (e.clientY - rect.top) / rect.height;
      targetPX = (mx - 0.5) * parallax;
      targetPY = (my - 0.5) * parallax;
    };

    const onLeave = () => {
      targetPX = 0;
      targetPY = 0;
    };

    resize();
    rafRef.current = requestAnimationFrame(draw);

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseleave", onLeave);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [density, maxSpeed, parallax]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
