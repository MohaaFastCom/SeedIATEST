"use client";
// Aperçu 100 % côté client : aucun appel API, aucun token consommé.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ContainerScroll } from "@/components/ui/container-scroll";
import { FREE_TOKENS } from "@/lib/tokens";

type Id = "lobby" | "scoreboard" | "menu";
// TODO: mettre capture/vidéo shaders avant & après
// Déposez vos fichiers dans public/demo/ puis écrivez leur chemin ci-dessous.
// Vidéo (.mp4, .webm) ou image (.webp, .jpg). Chaîne vide = fond sombre d'attente.
// Même cadrage avant et après pour un fondu propre.
const SCENARIOS: { id: Id; prompt: string; mots: RegExp; avant: string; apres: string }[] = [
  { id: "lobby", prompt: "Crée un lobby médiéval", mots: /lobby|m[ée]di|ch[âa]teau/i, avant: "", apres: "" }, // TODO: "/demo/lobby-avant.mp4", "/demo/lobby-apres.mp4"
  { id: "scoreboard", prompt: "Ajoute un scoreboard BedWars", mots: /score|bed ?wars/i, avant: "", apres: "" }, // TODO: "/demo/bedwars-avant.webp", "/demo/bedwars-apres.webp"
  { id: "menu", prompt: "Fais un menu 3 modes", mots: /menu|mode/i, avant: "", apres: "" }, // TODO: "/demo/menu-avant.webp", "/demo/menu-apres.webp"
];
const ETAPES = ["Monde généré", "Interface appliquée", "Synchronisé en direct"];
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

function Media({ src, alt, apres }: { src: string; alt: string; apres?: boolean }) {
  if (!src) return <div className={`size-full ${apres ? "bg-[radial-gradient(90%_70%_at_50%_25%,#14392b,#0b1210_55%,#060809)]" : "bg-[radial-gradient(90%_70%_at_50%_25%,#222b36,#0e1217_55%,#060809)]"}`} />;
  // muted est forcé via ref : sans cela, certains navigateurs bloquent la lecture automatique
  if (/\.(mp4|webm)$/i.test(src)) return <video ref={(v) => { if (v) { v.muted = true; v.play().catch(() => {}); } }} src={src} aria-label={alt} autoPlay loop muted playsInline className="size-full object-cover" />;
  return <img src={src} alt={alt} className="size-full object-cover" />;
}

// HUD léger affiché par-dessus le résultat. Retirez-le si votre capture contient déjà l'interface.
function Hud({ id }: { id: Id }) {
  const boite = "absolute bg-black/45 font-pixel text-xs text-white backdrop-blur-sm [text-shadow:1px_1px_0_#000]";
  if (id === "lobby") return (
    <div className={`${boite} left-1/2 top-4 w-64 -translate-x-1/2 rounded-md px-3 py-2 text-center`}>
      Bienvenue au Royaume
      <div className="mt-1.5 h-1 bg-amber-400" />
    </div>
  );
  if (id === "scoreboard") return (
    <div className={`${boite} right-3 top-4 w-40 rounded-sm px-3 py-2 leading-5`}>
      <p className="text-center text-yellow-300">BEDWARS</p>
      {[["Rouge", "text-red-400", "✔"], ["Bleu", "text-sky-400", "✔"], ["Vert", "text-green-400", "3"], ["Jaune", "text-yellow-300", "✘"]].map(([n, c, v]) => <p key={n} className="flex justify-between"><span className={c}>{n}</span>{v}</p>)}
      <p className="text-zinc-300">Kills : 0</p>
    </div>
  );
  return (
    <div className={`${boite} left-1/2 top-6 w-72 -translate-x-1/2 rounded-md border border-white/20 p-3 text-center`}>
      <p>Choisissez un mode</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {["PvP", "BedWars", "Survie"].map((n) => <p key={n} className="border border-white/25 bg-white/10 py-3">{n}</p>)}
      </div>
    </div>
  );
}

export function DemoLive() {
  const router = useRouter();
  const [choix, setChoix] = useState<(typeof SCENARIOS)[number] | null>(null);
  const [etape, setEtape] = useState(0); // 3 = résultat affiché
  const [texte, setTexte] = useState("");
  const [bulle, setBulle] = useState("");
  const modale = useRef<HTMLDialogElement>(null);
  const dejaVue = useRef(false);
  const fini = etape === ETAPES.length;
  const occupe = !!choix && !fini;

  // 3 étapes de 600 ms, puis la pop-up 1 s après le résultat (une seule fois)
  useEffect(() => {
    if (!choix) return;
    if (etape < ETAPES.length) {
      const t = setTimeout(() => setEtape(etape + 1), 600);
      return () => clearTimeout(t);
    }
    if (dejaVue.current) return;
    const t = setTimeout(() => { dejaVue.current = true; modale.current?.showModal(); }, 1000);
    return () => clearTimeout(t);
  }, [choix, etape]);

  function lancer(s: (typeof SCENARIOS)[number], message = s.prompt) {
    if (occupe) return;
    setChoix(s); setEtape(0); setBulle(message); setTexte("");
  }
  function envoyer(e: FormEvent) {
    e.preventDefault();
    const saisie = texte.trim();
    // Demande libre non reconnue : on montre le lobby, et on le dit
    if (saisie) lancer(SCENARIOS.find((s) => s.mots.test(saisie)) ?? SCENARIOS[0], saisie);
  }
  function inscription() {
    if (bulle) localStorage.setItem("seedai-prompt", bulle); // reprise dans le dashboard
    router.push("/connexion?inscription");
  }
  const horsDemo = choix && !choix.mots.test(bulle);

  return (
    <section id="demo" className="scroll-mt-20 overflow-clip rounded-3xl bg-[#f7faf8] text-[#14181f]">
      <ContainerScroll titleComponent={<>
        <h2 className="display text-balance text-5xl sm:text-7xl">Testez SeedAI, directement dans votre navigateur.</h2>
        <p className="mt-4 text-zinc-600">Aperçu interactif — aucun plugin requis pour essayer.</p>
      </>}>
        <div className="relative size-full overflow-hidden rounded-2xl">
          <Media src={(choix ?? SCENARIOS[0]).avant} alt="Monde avant modification" />
          {/* Chargé caché pendant les 3 étapes, puis révélé en fondu avec micro-zoom */}
          {choix && <div key={choix.id} aria-hidden={!fini} className={`absolute inset-0 transition duration-1000 ${EASE} motion-reduce:transition-none ${fini ? "scale-100 opacity-100" : "scale-105 opacity-0"}`}>
            <Media src={choix.apres} alt={`Après : ${choix.prompt}`} apres />
          </div>}
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 to-transparent to-45%" />
          <div aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_30px_rgb(0_0_0/.5)]" />
          {choix && <div className={`pointer-events-none absolute inset-0 transition-opacity delay-200 duration-700 ${fini ? "opacity-100" : "opacity-0"}`} aria-hidden={!fini}><Hud id={choix.id} /></div>}

          <div className="absolute inset-x-2 bottom-2 mx-auto max-w-xl space-y-2 sm:bottom-5">
            {bulle && <p className="ml-auto w-fit max-w-[85%] break-words rounded-2xl bg-zinc-900/75 px-4 py-2 text-sm text-white backdrop-blur">{bulle}</p>}
            <div aria-live="polite">
              {choix && <ul className="w-fit rounded-2xl bg-zinc-900/75 px-4 py-2 text-xs text-white backdrop-blur">
                {fini ? <li>✅ Aperçu appliqué{horsDemo && " (exemple : votre demande exacte s’exécute avec un compte)"}</li>
                  : ETAPES.map((t, i) => <li key={t} className={i < etape ? "text-emerald-300" : "text-zinc-400"}>{i < etape ? "✓" : "○"} {t}</li>)}
              </ul>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SCENARIOS.map((s) => <button key={s.id} disabled={occupe} onClick={() => lancer(s)} className="rounded-full bg-white/85 px-3 py-1.5 text-xs font-semibold backdrop-blur hover:bg-white disabled:opacity-50 sm:text-sm">{s.prompt}</button>)}
            </div>
            <form onSubmit={envoyer} className="flex gap-2 rounded-3xl bg-zinc-900/80 p-2 shadow-2xl backdrop-blur-md">
              <input value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={200} aria-label="Votre demande" placeholder="Que voulez-vous construire ?" className="min-w-0 flex-1 bg-transparent px-3 text-white placeholder:text-zinc-400" />
              <button aria-label="Envoyer" disabled={occupe || !texte.trim()} className="size-10 shrink-0 rounded-2xl bg-emerald-500 text-lg font-bold text-zinc-950 disabled:opacity-50">↑</button>
            </form>
          </div>
        </div>
      </ContainerScroll>

      <dialog ref={modale} aria-labelledby="demo-titre" className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-3xl bg-white p-7 text-center text-[#14181f] shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm">
        <button onClick={() => modale.current?.close()} aria-label="Fermer" className="absolute right-3 top-2 p-2 text-2xl text-zinc-400 hover:text-zinc-900">×</button>
        <h3 id="demo-titre" className="display text-4xl">Impressionnant, non ?</h3>
        <p className="mt-3 text-zinc-600">Créez votre compte gratuitement pour tester sur votre vrai serveur Minecraft avec {FREE_TOKENS} tokens offerts.</p>
        <button onClick={inscription} className="mt-6 w-full rounded-xl bg-emerald-500 px-4 py-3 font-bold text-zinc-950 hover:bg-emerald-400">Créer mon compte (+{FREE_TOKENS} tokens)</button>
        <a href="/SeedBridge.jar" download className="mt-2 block rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold hover:border-zinc-400">Télécharger SeedBridge.jar</a>
        <p className="mt-4 text-xs text-zinc-500">Aucun engagement • Undo gratuit en 1 clic</p>
      </dialog>
    </section>
  );
}
