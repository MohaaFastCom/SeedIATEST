"use client";
import { useEffect, useRef } from "react";

// Version allégée de « Ridgeline Dither Footer » : montagnes en pixels verts.
const TONES = ["#17191f", "#0d2a14", "#15491c", "#206b1f", "#329122", "#55bd28", "#8ee53f"];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hash = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const noise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = (x - i) ** 2 * (3 - 2 * (x - i)), v = (y - j) ** 2 * (3 - 2 * (y - j));
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const COLS: [string, [string, string][]][] = [
  ["Produit", [["Essayer en live", "/#creer"], ["Comment ça marche", "/#etapes"], ["Tarifs", "/#pricing"], ["Dashboard", "/dashboard"]]],
  ["Ressources", [["SeedBridge.jar", "/SeedBridge.jar"], ["FAQ", "/#faq"], ["EULA Minecraft", "https://aka.ms/MinecraftEULA"]]],
  ["Compte", [["Se connecter", "/connexion"], ["Créer un compte", "/connexion?inscription"], ["Parrainer un ami", "/dashboard"]]],
];

export function SiteFooter() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let mx = -999, my = -999, last = 0, raf = 0;
    const draw = (t: number) => {
      const w = Math.ceil(canvas.clientWidth / 4), h = Math.ceil(canvas.clientHeight / 4);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const crests = Array.from({ length: 5 }, (_, l) => Array.from({ length: w }, (_, x) => {
        const r = (f: number) => 1 - Math.abs(noise((x * f) / 100 + l * 9, l) * 2 - 1);
        return h * (0.42 + l * 0.13) - h * 0.38 * (r(2.2) ** 2 * 0.7 + r(6) * 0.22 + r(17) * 0.08);
      }));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let l = 4;
        while (l >= 0 && y < crests[l][x]) l--;
        let tone = 0;
        if (l >= 0) {
          const d = y - crests[l][x];
          tone = (0.3 + l * 0.16) * (1 - Math.min(1, d / (h * 0.3)) * 0.45) + (d < 2 ? 0.2 : 0);
          tone *= 1 - Math.max(0, noise(x / 40 + t / 4000, y / 12) - 0.55) * (1.2 - l * 0.2);
          tone += Math.max(0, 1 - Math.hypot(x - mx, y - my) / 30) * 0.3;
        }
        const k = Math.min(6, Math.max(0, Math.floor(tone * 6 + (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16)));
        ctx.fillStyle = TONES[k];
        ctx.fillRect(x, y, 1, 1);
      }
    };
    const loop = (t: number) => {
      const box = canvas.getBoundingClientRect();
      if (t - last > 60 && box.top < innerHeight) { draw(still ? 0 : t); last = t; }
      raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); mx = (e.clientX - b.left) / 4; my = (e.clientY - b.top) / 4; };
    canvas.addEventListener("pointermove", move);
    draw(0);
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); canvas.removeEventListener("pointermove", move); };
  }, []);
  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 px-4 pt-16 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <p className="font-pixel text-4xl">Seed<span className="text-grass-400">AI</span></p>
          <p className="mt-3 max-w-xs text-sm text-zinc-400">L’IA qui modifie votre serveur Minecraft en direct.</p>
          <a href="/#creer" className="block-btn mt-5 inline-block px-5 py-3 text-sm">Essayer gratuitement</a>
        </div>
        {COLS.map(([title, links]) => <nav key={title} aria-label={title}>
          <p className="font-pixel text-grass-300">{title}</p>
          <ul className="mt-3 space-y-2 text-sm text-zinc-400">{links.map(([label, href]) => <li key={label}><a href={href} className="hover:text-white">{label}</a></li>)}</ul>
        </nav>)}
      </div>
      <p className="mx-auto mt-12 flex max-w-6xl flex-wrap justify-between gap-2 border-t border-white/10 px-4 pt-5 text-xs text-zinc-500"><span>© {new Date().getFullYear()} SeedAI</span><span>SeedAI n’héberge pas de serveurs et n’est pas affilié à Mojang ou Microsoft.</span></p>
      <canvas ref={ref} aria-hidden className="block h-80 w-full [image-rendering:pixelated]" />
    </footer>
  );
}
