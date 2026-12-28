"use client";
import { useEffect, useRef } from "react";

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")`;
// [position horizontale, rayon, vitesse, phase]
const BLOBS = [[0.08, 0.2, 0.26, 0], [0.22, 0.13, 0.41, 2], [0.36, 0.11, 0.33, 4], [0.6, 0.1, 0.37, 1], [0.76, 0.16, 0.29, 3], [0.92, 0.19, 0.23, 5], [0.85, 0.1, 0.45, 0.5]];

/** Fond « lampe à lave » : des bulles vertes qui montent, descendent et fusionnent. */
export function HeroBackground() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0;
    const draw = (now: number) => {
      const w = Math.ceil(canvas.clientWidth / 8), h = Math.ceil(canvas.clientHeight / 8);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const t = now / 1000, size = Math.min(w, h * 1.6);
      const balls = BLOBS.map(([x, r, s, p]) => [
        w * (x + 0.07 * Math.sin(t * s * 0.7 + p)),
        h * (0.5 + 0.55 * Math.sin(t * s + p)),
        size * r * (1 + 0.18 * Math.sin(t * s * 1.9 + p)),
      ]);
      // Les deux réservoirs, en haut et en bas de la lampe.
      balls.push([w * 0.7, -h * 0.12, size * 0.24], [w * 0.3, h * 1.14, size * 0.26]);
      const image = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let f = 0;
        for (const [bx, by, br] of balls) f += (br * br) / ((x - bx) ** 2 + (y - by) ** 2 + 1);
        const edge = Math.min(1, Math.max(0, (f - 0.75) / 0.55));
        const core = Math.min(1, Math.max(0, (f - 1.3) / 2));
        image.data.set([47 + 42 * core, 122 + 78 * core, 31 + 8 * core, 150 * edge * edge * (3 - 2 * edge)], (y * w + x) * 4);
      }
      ctx.putImageData(image, 0, 0);
    };
    const loop = (now: number) => {
      if (now - last > 33 && canvas.getBoundingClientRect().bottom > 0) { draw(now); last = now; }
      raf = requestAnimationFrame(loop);
    };
    draw(0);
    if (!still) raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <canvas ref={ref} className="h-full w-full blur-xl" />
      <div className="absolute inset-0 opacity-20 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#050a06]" />
    </div>
  );
}
