"use client";
// Aperçu 100 % côté client : aucun appel API, aucun token consommé.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ContainerScroll } from "@/components/ui/container-scroll";
import { FREE_TOKENS } from "@/lib/tokens";

// Vos captures (public/demo/). Le scoreboard d'origine a été effacé de monde.jpg.
const FOND = "/demo/monde.jpg";
const MENU = "/demo/menu.png";

type Id = "scoreboard" | "tab" | "menu";
const SCENARIOS: { id: Id; prompt: string; mots: RegExp }[] = [
  { id: "scoreboard", prompt: "Crée un scoreboard", mots: /score/i },
  { id: "tab", prompt: "Crée un TAB", mots: /\btab\b/i },
  { id: "menu", prompt: "Crée un menu mini-jeu", mots: /menu|mini.?jeu/i },
];
const JOUEURS = [["VotrePseudo", "ADMIN"], ["Lina_MC", "ADMIN"], ["Alex_Builder", "JOUEUR"], ["Steve_PvP", "JOUEUR"], ["Pixel_Nox", "JOUEUR"], ["Kryo_", "JOUEUR"]];
const ENTREE = "transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] starting:opacity-0 motion-reduce:transition-none";
const MC = "font-pixel text-white [text-shadow:1px_1px_0_rgb(0_0_0/.75)]";

function Scoreboard() {
  return (
    <div className={`${MC} ${ENTREE} absolute right-0 top-1/2 w-52 -translate-y-1/2 bg-black/40 px-3 py-2 text-xs leading-5 starting:translate-x-10 sm:w-60 sm:text-sm`}>
      <p className="text-center text-[#ff5555]">✿ ROYAUME ANCIEN ✿</p>
      <hr className="my-1.5 border-[#555]" />
      <p>Joueur : <span className="text-[#ff5555]">VotrePseudo</span></p>
      <p>Rang : <span className="text-zinc-300">default</span></p>
      <p>Pièces : <span className="text-[#ffaa00]">0 ✿</span></p>
      <hr className="my-1.5 border-[#555]" />
      <p>En ligne : <span className="text-[#55ff55]">6/100</span></p>
      <p className="text-[#ff5555]">✿ Bonne chance !</p>
    </div>
  );
}

function Tab() {
  return (
    <div className={`${MC} ${ENTREE} mx-auto w-full max-w-md bg-black/55 p-2 text-center text-xs starting:scale-95`}>
      <p className="text-[#ff5555]">✿ ROYAUME ANCIEN ✿</p>
      <p className="mb-2 text-zinc-300">Bienvenue, aventurier</p>
      <ul className="grid gap-px sm:grid-cols-2">
        {JOUEURS.map(([nom, grade], i) => (
          <li key={nom} className="flex items-center gap-1.5 bg-white/10 px-1.5 py-0.5 text-left">
            <span className="size-3 shrink-0" style={{ background: `hsl(${i * 55 + 20} 45% 45%)` }} />
            <span className={grade === "ADMIN" ? "text-[#ff5555]" : "text-[#aaaaaa]"}>[{grade}]</span>
            <span className="min-w-0 flex-1 truncate">{nom}</span>
            <span aria-label="Bon ping" role="img" className="flex items-end gap-px">{[3, 5, 7, 9, 11].map((h) => <span key={h} className="w-0.5 bg-[#55ff55]" style={{ height: h }} />)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2">En ligne : <span className="text-[#55ff55]">6/100</span></p>
      <p className="text-[#ffaa00]">play.royaume-ancien.fr</p>
    </div>
  );
}

export function DemoLive() {
  const router = useRouter();
  const [choix, setChoix] = useState<(typeof SCENARIOS)[number] | null>(null);
  const [fini, setFini] = useState(false);
  const [texte, setTexte] = useState("");
  const [bulle, setBulle] = useState("");
  const modale = useRef<HTMLDialogElement>(null);
  const dejaVue = useRef(false);
  const occupe = !!choix && !fini;

  // 1 s de chargement, puis la pop-up 1 s après le résultat (une seule fois)
  useEffect(() => {
    if (!choix) return;
    if (!fini) {
      const t = setTimeout(() => setFini(true), 1000);
      return () => clearTimeout(t);
    }
    if (dejaVue.current) return;
    const t = setTimeout(() => { dejaVue.current = true; modale.current?.showModal(); }, 1000);
    return () => clearTimeout(t);
  }, [choix, fini]);

  function lancer(s: (typeof SCENARIOS)[number], message = s.prompt) {
    if (occupe) return;
    if (s.id === "menu") new window.Image().src = MENU; // préchargé pendant l'attente
    setChoix(s); setFini(false); setBulle(message); setTexte("");
  }
  function envoyer(e: FormEvent) {
    e.preventDefault();
    const saisie = texte.trim();
    if (saisie) lancer(SCENARIOS.find((s) => s.mots.test(saisie)) ?? SCENARIOS[0], saisie);
  }
  function inscription() {
    localStorage.setItem("seedai-prompt", bulle); // reprise dans le dashboard
    router.push("/connexion?inscription");
  }
  const horsDemo = choix && !choix.mots.test(bulle);

  return (
    <section id="demo" className="scroll-mt-20 overflow-clip rounded-3xl bg-[#f7faf8] text-[#14181f]">
      <ContainerScroll titleComponent={<>
        <h2 className="display text-balance text-5xl sm:text-7xl">Testez SeedAI, directement dans votre navigateur.</h2>
        <p className="mt-4 text-zinc-600">Aperçu interactif — aucun plugin requis pour essayer.</p>
      </>}>
        <div className="relative size-full overflow-hidden rounded-2xl bg-zinc-900">
          <img src={FOND} alt="Plateforme en ardoise dans un monde Minecraft au coucher du soleil" className="absolute inset-0 size-full object-cover" />
          <div aria-hidden className="absolute inset-0 shadow-[inset_0_0_100px_20px_rgb(0_0_0/.35)]" />

          <div className="relative flex size-full flex-col gap-2 p-2 sm:p-4">
            {/* Zone des résultats : ne passe jamais sous la barre de prompt */}
            <div className="relative min-h-0 flex-1">
              {fini && choix?.id === "scoreboard" && <Scoreboard />}
              {fini && choix?.id === "tab" && <Tab />}
              {fini && choix?.id === "menu" && (
                <div className={`${ENTREE} flex size-full items-center justify-center starting:scale-[.92]`}>
                  <img src={MENU} alt="Menu de mini-jeux ouvert en jeu" className="max-h-full max-w-full rounded-md object-contain shadow-[0_24px_60px_rgb(0_0_0/.6)]" />
                </div>
              )}
            </div>

            <div className="mx-auto w-full max-w-xl space-y-2">
              {bulle && <p className="ml-auto w-fit max-w-[85%] break-words rounded-2xl bg-zinc-900/80 px-4 py-1.5 text-sm text-white backdrop-blur">{bulle}</p>}
              <p aria-live="polite" className="w-fit rounded-2xl bg-zinc-900/80 px-4 py-1.5 text-xs text-white backdrop-blur empty:hidden">
                {choix && (fini ? <><span className="text-emerald-400">✓</span> Appliqué en direct{horsDemo && " (ceci est un exemple)"}</> : "Application en cours…")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SCENARIOS.map((s) => <button key={s.id} disabled={occupe} onClick={() => lancer(s)} className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold hover:bg-white disabled:opacity-50 sm:text-sm">{s.prompt}</button>)}
              </div>
              <form onSubmit={envoyer} className="flex gap-2 rounded-3xl bg-zinc-900/80 p-2 shadow-2xl backdrop-blur-md">
                <input value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={200} aria-label="Votre demande" placeholder="Que voulez-vous construire ?" className="min-w-0 flex-1 bg-transparent px-3 text-white placeholder:text-zinc-400" />
                <button aria-label="Envoyer" disabled={occupe || !texte.trim()} className="size-10 shrink-0 rounded-2xl bg-emerald-500 text-lg font-bold text-zinc-950 disabled:opacity-50">↑</button>
              </form>
            </div>
          </div>
        </div>
      </ContainerScroll>

      {/* Voile sans flou : le résultat reste visible derrière la pop-up */}
      <dialog ref={modale} aria-labelledby="demo-titre" className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-3xl bg-white p-7 text-center text-[#14181f] shadow-2xl backdrop:bg-black/40">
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
