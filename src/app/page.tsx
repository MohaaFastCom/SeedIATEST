"use client";
import { Hosts } from "@/components/Hosts";
import { ZipChest } from "@/components/ZipChest";
import { HeroScene } from "@/components/HeroScene";
import { useEffect, useState } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { FinalCta } from "@/components/FinalCta";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import LogoVortex from "@/components/LogoVortex";
import { Faq } from "@/components/Faq";
import { Pricing } from "@/components/Pricing";
import { supabase } from "@/lib/supabase";
import { DemoLive } from "@/components/DemoLive";
import { Steps } from "@/components/Steps";
import { ServerPreview } from "@/components/ServerPreview";
import { FREE_TOKENS } from "@/lib/tokens";

const IDEAS = {
  "Survie médiévale": "Construis une arène en pierre de 20x5x20, garde l'inventaire à la mort et affiche le titre « Bienvenue au Royaume »",
  "Créatif entre amis": "Pose une plateforme en quartz de 32x1x32, arrête le cycle jour et nuit et crée un grade Bâtisseur",
  "Survie chill": "Désactive les dégâts de chute, empêche les mobs d'abîmer les blocs et crée un grade VIP doré",
};
const TABS = {
  Plugins: "Avec PaperMC, les .jar compatibles avec votre version sont téléchargés depuis Modrinth et rangés dans plugins/.",
  Grades: "Les grades LuckPerms sont déjà créés avec leurs préfixes colorés. Indiquez votre pseudo et vous êtes admin.",
  Réglages: "server.properties, bukkit.yml et le message d'accueil coloré sont remplis selon votre description.",
};
const title = "display text-5xl sm:text-7xl";

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [tab, setTab] = useState<keyof typeof TABS>("Plugins");
  const [preview, setPreview] = useState("Survie médiévale");

  useEffect(() => {
    const text = IDEAS["Survie médiévale"];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setTyped(text);
    let i = 0;
    const id = setInterval(() => { i = (i + 1) % (text.length + 40); setTyped(text.slice(0, i)); }, 55);
    return () => clearInterval(id);
  }, []);

  // Après connexion, ouvre le dashboard avec la phrase mise de côté
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session && !document.hidden && localStorage.getItem("seedai-prompt")) router.push("/dashboard");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  async function start() {
    if (prompt.trim()) localStorage.setItem("seedai-prompt", prompt.trim());
    const { data: { session } } = await supabase.auth.getSession();
    router.push(session ? "/dashboard" : "/connexion");
  }

  return (
    <div className="bg-white p-2 sm:p-3">
      <SiteHeader active="creer" />

      <main className="space-y-2 sm:space-y-3">
        <section id="creer" className="sky relative min-h-[calc(100svh-1.5rem)] overflow-hidden rounded-3xl px-4 pb-64 pt-36 lg:pt-28 text-center">
          <i aria-hidden className="cloud left-[6%] top-40" /><i aria-hidden className="cloud right-[12%] top-64" style={{ animationDelay: "-20s" }} />
          <i aria-hidden className="cloud left-[18%] top-24 scale-50" style={{ animationDelay: "-7s" }} />
          <i aria-hidden className="cloud right-[4%] top-[26rem] scale-75" style={{ animationDelay: "-11s" }} />
          <i aria-hidden className="cloud left-[3%] top-[30rem] scale-[.6]" style={{ animationDelay: "-3s" }} />
          <div className="relative mx-auto max-w-4xl">
            <ServerPreview idea={preview} />
            <h1 className="display mt-4 text-[length:clamp(3.2rem,9vw,6.5rem)] text-white [text-shadow:0_4px_0_rgb(10_50_110/.35)]"><span className="levite block">Votre serveur <span className="whitespace-nowrap"><LogoVortex className="mr-[0.2em] align-[-0.1em]" />Minecraft,</span></span><span className="levite block" style={{ animationDelay: "-0.6s" }}>modifié en direct</span></h1>
            <p style={{ animationDelay: "-1.2s" }} className="levite mx-auto mt-4 max-w-xl text-balance font-semibold text-white [text-shadow:0_2px_6px_rgb(8_37_74/.6)] sm:text-lg">Glissez SeedBridge.jar dans plugins/, tapez /seed pair en jeu, puis écrivez ce que vous voulez.</p>
            <div className="mx-auto mt-7 max-w-2xl rounded-3xl bg-white p-3 text-left shadow-[0_20px_50px_-18px_rgb(10_60_120/.45)]">
              <textarea aria-label="Votre demande" maxLength={500} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={typed} className="min-h-24 w-full resize-none bg-transparent p-2 outline-none placeholder:text-zinc-400" />
              <div className="flex flex-wrap items-center gap-3">
                <p className="mr-auto px-2 text-xs text-zinc-500">{FREE_TOKENS} tokens offerts. Undo gratuit.</p>
                <a href="/SeedBridge.jar" download className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold hover:border-zinc-400">SeedBridge.jar gratuit</a>
                <button onClick={start} className="block-btn px-5 py-2.5 text-sm">Essayer en live</button>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {Object.entries(IDEAS).map(([name, text]) => (
                <button key={name} onClick={() => { setPrompt(text); setPreview(name); }} className="rounded-xl border border-white bg-white/60 px-4 py-1.5 text-sm font-medium text-[#08254a] hover:bg-white">{name}</button>
              ))}
            </div>
          </div>
          <div aria-hidden className="floor" />
          <HeroScene />
        </section>

        <DemoLive />

        <div className="overflow-clip rounded-3xl bg-[#17191f]">
        <section id="contenu" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-24 text-center">
          <h2 className={title}>Tout ça<br /><span className="text-grass-400">dans le zip.</span></h2>
          <div className="mt-8 flex justify-center gap-3">
            {(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => (
              <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={`rounded-lg border-4 px-4 py-2 font-pixel transition hover:-translate-y-1 ${tab === t ? "border-white bg-grass-500/30 text-white" : "border-white/15 bg-white/5 text-zinc-400"}`}>{t}</button>
            ))}
          </div>
          <p className="mx-auto mt-6 min-h-20 max-w-lg text-lg text-zinc-400">{TABS[tab]}</p>
          <ZipChest tab={tab} />
        </section>

        <Steps />

        </div>

        <Hosts />

        <Pricing />

        <Faq />
      </main>
      <div className="mt-2 overflow-clip rounded-3xl bg-[#17191f] sm:mt-3">
        <FinalCta />
        <SiteFooter />
      </div>
    </div>
  );
}
