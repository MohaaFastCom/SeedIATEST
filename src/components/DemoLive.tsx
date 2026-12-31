"use client";
// Aperçu 100 % côté client : aucun appel API, aucun token consommé.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ContainerScroll } from "@/components/ui/container-scroll";
import { FREE_TOKENS } from "@/lib/tokens";

type Id = "lobby" | "scoreboard" | "menu";
// REMPLACER ICI : mettez vos captures dans public/demo/ puis renseignez avant / apres
// (ex. "/demo/lobby-apres.webp"). Tant que c'est vide, le décor dessiné est affiché.
const SCENARIOS: { id: Id; prompt: string; mots: RegExp; avant: string; apres: string }[] = [
  { id: "lobby", prompt: "Crée un lobby médiéval", mots: /lobby|m[ée]di|ch[âa]teau/i, avant: "", apres: "" },
  { id: "scoreboard", prompt: "Ajoute un scoreboard BedWars", mots: /score|bed ?wars/i, avant: "", apres: "" },
  { id: "menu", prompt: "Fais un menu 3 modes", mots: /menu|mode/i, avant: "", apres: "" },
];
const ETAPES = ["Monde généré", "Interface appliquée", "Synchronisé en direct"];
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

function Decor({ id }: { id?: Id }) {
  return (
    <div className="absolute inset-0 bg-gradient-to-b from-[#6fa8e8] to-[#dceefa]">
      <svg aria-hidden viewBox="0 0 160 90" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" className="absolute inset-x-0 top-0 h-[55%] w-full sm:h-full">
        <path fill="#fff" opacity=".7" d="M18 14h8v-4h12v4h8v5H18zM112 22h7v-4h10v4h8v4h-25z" />
        <path fill="#62c92a" d="M0 58h160v5H0z" /><path fill="#8a5a36" d="M0 63h160v27H0z" />
        {id === "lobby" && <g>
          <path fill="#8b919b" d="M45 36h70v22H45zM38 24h16v34H38zM106 24h16v34h-16z" />
          <path fill="#6d737d" d="M38 20h4v4h-4zM50 20h4v4h-4zM106 20h4v4h-4zM118 20h4v4h-4zM58 32h6v4h-6zM74 32h12v4H74zM96 32h6v4h-6z" />
          <path fill="#4a2f1b" d="M73 43h14v15H73z" /><path fill="#c8372d" d="M58 40h6v10h-6zM96 40h6v10h-6z" />
          <path fill="#ffd34d" d="M44 32h4v5h-4zM112 32h4v5h-4z" />
        </g>}
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-[45%] bg-[#8a5a36] sm:hidden" />
      {id === "scoreboard" && (
        <div className="absolute right-3 top-1/4 w-44 bg-black/60 p-3 font-pixel text-xs leading-6 text-white">
          <p className="text-center text-yellow-300">BEDWARS</p>
          {[["Rouge", "text-red-400", "✔"], ["Bleu", "text-sky-400", "✔"], ["Vert", "text-green-400", "3"], ["Jaune", "text-yellow-300", "✘"]].map(([n, c, v]) => <p key={n} className="flex justify-between"><span className={c}>{n}</span>{v}</p>)}
          <p className="text-zinc-300">Kills : 0</p>
        </div>
      )}
      {id === "menu" && (
        <div className="absolute left-1/2 top-[22%] w-64 -translate-x-1/2 border-4 border-[#555] bg-[#c6c6c6] p-3 text-center font-pixel text-xs text-[#333]">
          <p>Choisissez un mode</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {[["⚔️", "PvP"], ["🛏️", "BedWars"], ["🌲", "Survie"]].map(([i, n]) => <div key={n} className="border-2 border-white bg-[#8b8b8b] py-2 text-white"><span className="block text-2xl">{i}</span>{n}</div>)}
          </div>
        </div>
      )}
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
          {choix?.avant ? <img src={choix.avant} alt="Monde avant modification" className="absolute inset-0 size-full object-cover" /> : <Decor />}
          {/* Le résultat apparaît en fondu par-dessus l’état « avant » */}
          {fini && choix && <div key={choix.id} className={`absolute inset-0 transition duration-700 ${EASE} starting:scale-105 starting:opacity-0 motion-reduce:transition-none`}>
            {choix.apres ? <img src={choix.apres} alt={`Après : ${choix.prompt}`} className="size-full object-cover" /> : <Decor id={choix.id} />}
          </div>}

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
