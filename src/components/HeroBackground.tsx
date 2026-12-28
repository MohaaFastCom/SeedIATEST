"use client";
import { useEffect, useRef } from "react";

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")`;
// Les quatre coins : [x, y, vitesse, phase]
const CORNERS = [[0, 0, 0.35, 0], [1, 0, 0.28, 2], [0, 1, 0.31, 4], [1, 1, 0.25, 1]];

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
      const t = now / 1000, u = Math.min(w, h);
      // Dans chaque coin : une réserve et deux petites bulles qui s'en détachent puis reviennent.
      const balls = CORNERS.flatMap(([cx, cy, s, p]) => {
        const dx = cx ? -1 : 1, dy = cy ? -1 : 1;
        const a = 0.5 + 0.5 * Math.sin(t * s + p), b = 0.5 + 0.5 * Math.sin(t * s * 1.7 + p * 2);
        return [
          [cx * w, cy * h, u * (0.16 + 0.02 * a)],
          [cx * w + dx * u * (0.05 + 0.15 * b), cy * h + dy * u * (0.08 + 0.3 * a), u * 0.08],
          [cx * w + dx * u * (0.1 + 0.26 * a), cy * h + dy * u * (0.03 + 0.08 * b), u * 0.065],
        ];
      });
      const image = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let f = 0;
        for (const [bx, by, br] of balls) {
          // Portée limitée : le centre de l'écran reste sombre.
          const q = 1 - ((x - bx) ** 2 + (y - by) ** 2) / (br * br * 3.2);
          if (q > 0) f += q * q;
        }
        const edge = Math.min(1, Math.max(0, (f - 0.3) / 0.3));
        const core = Math.min(1, Math.max(0, (f - 0.6) / 0.8));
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
      <canvas ref={ref} className="absolute -left-8 -top-8 h-[calc(100%+4rem)] w-[calc(100%+4rem)] max-w-none blur-xl" />
      <div className="absolute inset-0 opacity-20 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#050a06]" />
    </div>
  );
}
