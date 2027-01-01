"use client";
// Île en blocs construite au scroll (canvas, textures générées, aucune image externe).
import { PLUGIN } from "@/lib/download";
import { useEffect, useRef, useState } from "react";
import { useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";

const CHAPITRES = [
  { slot: "Installer", titre: "Glissez.", texte: "SeedBridge.jar dans plugins/. Un seul fichier.", cmd: "plugins/ ← SeedBridge.jar", reponse: "SeedBridge activé" },
  { slot: "Relier", titre: "Reliez.", texte: "Une commande en jeu et votre serveur vous écoute.", cmd: "/seed pair", reponse: "Serveur relié" },
  { slot: "Construire", titre: "Demandez.", texte: "Écrivez la phrase, les blocs se posent en direct.", cmd: "Construis une arène en pierre", reponse: "Arène posée" },
  { slot: "Habiller", titre: "Changez tout.", texte: "Scoreboard, TAB, menus. Et /seed undo si ça ne vous plaît pas.", cmd: "Ajoute un scoreboard", reponse: "Scoreboard affiché" },
];
const COULEURS = { herbe: [98, 201, 42], terre: [138, 90, 54], pierre: [128, 132, 140], bois: [176, 130, 74], coffre: [160, 104, 40], balise: [110, 235, 220], lampe: [255, 205, 90] };
type Type = keyof typeof COULEURS;
type Bloc = { x: number; y: number; z: number; t: Type; c: number; d: number }; // c : chapitre (-1 = déjà là), d : retard 0..1

const BLOCS: Bloc[] = [];
const poser = (x: number, y: number, z: number, t: Type, c = -1, d = 0) => BLOCS.push({ x, y, z, t, c, d });
for (let k = 0; k < 4; k++) for (let x = k; x < 9 - k; x++) for (let z = k; z < 9 - k; z++) poser(x, -k, z, k === 0 ? "herbe" : k === 1 ? "terre" : "pierre");
poser(1, 1, 7, "coffre", 0);
poser(7, 1, 1, "balise", 1); // à l’écart de l’arène pour que le faisceau reste dégagé
for (let x = 2; x <= 6; x++) for (let z = 2; z <= 6; z++) {
  const bordX = x === 2 || x === 6, bordZ = z === 2 || z === 6, d = (x + z - 4) / 10;
  if (!bordX && !bordZ) poser(x, 0, z, "bois", 2, d);
  else if (!(x === 4 && z === 6)) for (let y = 1; y <= (bordX && bordZ ? 3 : 1); y++) poser(x, y, z, "pierre", 2, d + y * 0.12);
  if (bordX && bordZ) poser(x, 4, z, "lampe", 2, 1);
}
BLOCS.sort((a, b) => a.x + a.y + a.z - (b.x + b.y + b.z)); // ordre du peintre
const borne = (v: number) => Math.min(1, Math.max(0, v));

// Texture 8×8 à la Minecraft ; « cote » ajoute la frange d’herbe sur les faces latérales
function texture(t: Type, cote: boolean) {
  const c = document.createElement("canvas"); c.width = c.height = 8;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 64; i++) {
    const base = t === "herbe" && cote && i >= 16 + (i % 3 === 0 ? 8 : 0) ? COULEURS.terre : COULEURS[t];
    const bruit = (((i * 7919 + t.length * 131) % 17) - 8) * 2.5 - (t === "coffre" && (i >> 3) === 3 ? 60 : 0);
    g.fillStyle = `rgb(${base.map((v) => v + bruit).join()})`; g.fillRect(i % 8, i >> 3, 1, 1);
  }
  return c;
}

export function IleVivante() {
  const section = useRef<HTMLElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const textures = useRef<Record<string, HTMLCanvasElement>>({});
  const calme = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const [p, setP] = useState(0);
  const [taille, setTaille] = useState([0, 0]);
  useMotionValueEvent(scrollYProgress, "change", setP);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setTaille([e.contentRect.width, e.contentRect.height]));
    ro.observe(toile.current!);
    return () => ro.disconnect();
  }, []);

  const cp = p * 4;
  const i = Math.min(3, Math.floor(cp));
  const local = cp - i;
  const ch = CHAPITRES[i];

  useEffect(() => {
    const cv = toile.current!, [w, h] = taille, r = window.devicePixelRatio || 1;
    if (!w) return;
    cv.width = w * r; cv.height = h * r;
    const g = cv.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    const a = Math.min(w / 20, h / 14), cx = w / 2, cy = h / 2 - 4 * a;
    let balise: [number, number] | null = null;
    for (const b of BLOCS) {
      const v = b.c < 0 ? 1 : borne((cp - b.c - 0.3 - b.d * 0.4) / 0.2);
      if (!v) continue;
      const x = cx + (b.x - b.z) * a, y = cy + ((b.x + b.z) * a) / 2 - b.y * a - (calme ? 0 : (1 - v) ** 3 * 6 * a);
      const face = (cote: boolean, ux: number, uy: number, vx: number, vy: number, ox: number, oy: number, ombre: number) => {
        g.setTransform((r * ux) / 8, (r * uy) / 8, (r * vx) / 8, (r * vy) / 8, r * ox, r * oy);
        g.drawImage((textures.current[b.t + cote] ??= texture(b.t, cote)), 0, 0, 8.08, 8.08);
        g.fillStyle = `rgba(0,0,0,${ombre})`; g.fillRect(0, 0, 8.08, 8.08);
      };
      g.globalAlpha = v;
      face(false, a, a / 2, -a, a / 2, x, y, 0);
      face(true, a, a / 2, 0, a, x - a, y + a / 2, 0.22);
      face(true, a, -a / 2, 0, a, x, y + a, 0.42);
      if (b.t === "balise") balise = [x, y + a / 2];
    }
    g.setTransform(r, 0, 0, r, 0, 0); g.globalAlpha = 1;
    if (balise) {
      const [x, y] = balise, faisceau = g.createLinearGradient(0, y, 0, 0);
      faisceau.addColorStop(0, "rgba(150,255,230,.85)"); faisceau.addColorStop(1, "rgba(150,255,230,0)");
      g.fillStyle = faisceau; g.fillRect(x - a / 4, 0, a / 2, y);
    }
  }, [cp, taille, calme]);

  const aller = (n: number) => {
    const s = section.current!;
    window.scrollTo({ top: s.getBoundingClientRect().top + window.scrollY + ((n + 0.92) / 4) * (s.offsetHeight - window.innerHeight) });
  };

  return (
    <section ref={section} id="contenu" className="relative -mx-2 h-[420vh] bg-[#17191f] sm:-mx-3">
      <span id="etapes" className="absolute top-[100vh]" />
      <div className="sticky top-0 flex h-dvh flex-col overflow-hidden px-4 pb-4 pt-24 text-white">
        {/* Le jour tombe au fil du scroll */}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#1668d9] to-[#8fd3fb]" />
        <div aria-hidden className="absolute inset-0 bg-[#17191f] bg-[radial-gradient(1.5px_1.5px_at_20%_30%,#fff,transparent),radial-gradient(1.5px_1.5px_at_70%_60%,#fff,transparent),radial-gradient(1px_1px_at_40%_80%,#fff,transparent)] bg-[length:230px_190px]" style={{ opacity: borne((cp - 0.8) / 2.4) }} />

        <div className="relative text-center [text-shadow:0_2px_8px_rgb(8_20_45/.7)]">
          <h2 className="display text-6xl sm:text-8xl">{ch.titre}</h2>
          <p className="mx-auto mt-2 max-w-md text-balance font-semibold">{ch.texte}</p>
        </div>

        <div className="relative min-h-0 flex-1">
          <canvas ref={toile} role="img" aria-label="Une île en blocs qui se construit à chaque commande" className="absolute inset-0 size-full" />
          {cp > 3.45 && (
            <div className="absolute right-0 top-1/4 bg-black/55 px-3 py-2 font-pixel text-[11px] leading-5 transition duration-700 starting:translate-x-10 starting:opacity-0 sm:text-sm">
              <p className="text-center text-[#ff5555]">ROYAUME</p>
              <p>Joueur : <span className="text-[#ff5555]">Vous</span></p>
              <p>Pièces : <span className="text-[#ffaa00]">0</span></p>
              <p>En ligne : <span className="text-[#55ff55]">1/100</span></p>
            </div>
          )}
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div className="min-h-16 rounded-lg bg-black/60 px-3 py-2 font-pixel text-xs leading-6 sm:text-sm">
            <p>&lt;Vous&gt; {ch.cmd.slice(0, Math.ceil(borne(local / 0.3) * ch.cmd.length))}<span aria-hidden className="animate-pulse">_</span></p>
            {local > 0.85 && <p className="text-[#8ee53f]">[SeedAI] {ch.reponse} ✔</p>}
          </div>
          <nav aria-label="Étapes" className="mt-3 grid grid-cols-4 gap-1 rounded-lg border-4 border-black/60 bg-[#8b8b8b] p-1">
            {CHAPITRES.map((c, n) => (
              <button key={c.slot} onClick={() => aller(n)} aria-current={n === i} className={`border-4 py-2 font-pixel text-[10px] sm:text-xs ${n === i ? "border-white bg-grass-800" : "border-[#555] bg-[#3a3a3a]"}`}>{c.slot}</button>
            ))}
          </nav>
          <div className="mt-3 flex justify-center gap-3 text-sm">
            <a href={PLUGIN.url} download className="block-btn block-btn-clair px-4 py-2.5">SeedBridge.jar gratuit</a>
            <a href="/connexion?inscription" className="block-btn px-4 py-2.5">Créer mon compte</a>
          </div>
        </div>
      </div>
    </section>
  );
}
