"use client";
import { PLUGIN } from "@/lib/download";
// Aperçu 100 % côté client : aucun appel API, aucun token consommé.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ContainerScroll } from "@/components/ui/container-scroll";
import { FREE_TOKENS } from "@/lib/tokens";

// Vos captures (public/demo/). scoreboard.png et tab.png sont détourées : fond translucide.
const FOND = "/demo/monde.jpg";
const MENU = "/demo/menu.png";

type Id = "scoreboard" | "tab" | "menu";
const SCENARIOS: { id: Id; prompt: string; mots: RegExp }[] = [
  { id: "scoreboard", prompt: "Crée un scoreboard", mots: /score/i },
  { id: "tab", prompt: "Crée un TAB", mots: /\btab\b/i },
  { id: "menu", prompt: "Crée un menu mini-jeu", mots: /menu|mini.?jeu/i },
];
const ENTREE = "transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] starting:opacity-0 motion-reduce:transition-none";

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
        {/* Ordinateur : cadre 16:9, la capture entière est visible. Mobile : la barre passe sous l'image. */}
        <div className="relative overflow-hidden rounded-md">
          <div className="relative aspect-video w-full">
            <img src={FOND} alt="Plateforme en ardoise dans un monde Minecraft au coucher du soleil" className="size-full object-cover" />
            <div className="absolute inset-2 md:inset-x-4 md:bottom-40 md:top-4">
              {fini && choix?.id === "scoreboard" && <img src="/demo/scoreboard.png" alt="Scoreboard Minecraft affiché en jeu" className={`${ENTREE} absolute right-0 top-1/2 h-[68%] w-auto md:h-[min(100%,18rem)] -translate-y-1/2 starting:translate-x-10`} />}
              {fini && choix?.id === "tab" && <img src="/demo/tab.png" alt="Liste TAB Minecraft affichée en jeu" className={`${ENTREE} mx-auto block h-auto w-[68%] max-w-full md:h-[min(100%,18rem)] md:w-auto object-contain object-top starting:scale-95`} />}
              {fini && choix?.id === "menu" && (
                <div className={`${ENTREE} flex size-full items-center justify-center starting:scale-[.92]`}>
                  <img src={MENU} alt="Menu de mini-jeux ouvert en jeu" className="max-h-full max-w-full rounded-md object-contain shadow-[0_24px_60px_rgb(0_0_0/.6)]" />
                </div>
              )}
            </div>
          </div>

          <div className="py-2 md:absolute md:inset-x-4 md:bottom-4 md:py-0">
            <div className="mx-auto w-full max-w-xl space-y-2">
              <div className="flex items-end justify-between gap-2">
                <p aria-live="polite" className="w-fit shrink-0 rounded-2xl bg-zinc-900/80 px-4 py-1.5 text-xs text-white backdrop-blur empty:invisible">
                  {choix && (fini ? <><span className="text-emerald-400">✓</span> Appliqué en direct{horsDemo && " (ceci est un exemple)"}</> : "Application en cours…")}
                </p>
                {bulle && <p className="min-w-0 break-words rounded-2xl bg-zinc-900/80 px-4 py-1.5 text-sm text-white backdrop-blur">{bulle}</p>}
              </div>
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
        <a href={PLUGIN.url} download className="mt-2 block rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold hover:border-zinc-400">Télécharger SeedBridge.jar</a>
        <p className="mt-4 text-xs text-zinc-500">Aucun engagement • Undo gratuit en 1 clic</p>
      </dialog>
    </section>
  );
}
