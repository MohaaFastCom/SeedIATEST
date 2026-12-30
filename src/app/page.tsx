"use client";
import { useEffect, useState } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { FinalCta } from "@/components/FinalCta";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { GlowButton } from "@/components/ui/glow-button";
import { HeroBackground } from "@/components/HeroBackground";
import LogoVortex from "@/components/LogoVortex";
import { Faq } from "@/components/Faq";
import { Pricing } from "@/components/Pricing";
import { supabase } from "@/lib/supabase";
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
const title = "font-pixel text-4xl leading-tight sm:text-5xl";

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
        <section id="creer" className="relative -mt-16 flex min-h-[calc(100svh-1.5rem)] items-center overflow-hidden rounded-3xl bg-[#050a06] pb-10 pt-24">
          <HeroBackground />
          {/* voile sombre derrière le texte */}
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(5_10_6/0.88)_0%,rgb(5_10_6/0.6)_45%,transparent_75%)]" />
          <div className="relative mx-auto w-full max-w-6xl px-4 text-center">
            <ServerPreview idea={preview} />
            <h1 className="font-pixel text-[length:clamp(2.25rem,10.5vw,3rem)] font-semibold leading-[1.15] text-white [text-shadow:0_3px_0_rgb(0_0_0/0.9),0_0_28px_rgb(0_0_0/0.9)] sm:text-[length:clamp(2.5rem,min(5.6vw,9vh),4.5rem)]">
              <span className="levite block">
                Votre serveur{" "}
                <span className="whitespace-nowrap">
                  <LogoVortex className="mr-[0.2em] align-[-0.15em]" />
                  Minecraft,
                </span>
              </span>
              <span className="levite block text-balance text-grass-400" style={{ animationDelay: "-0.6s" }}>modifié <span className="cadre bg-grass-800 text-white">en direct.</span></span>
            </h1>
            <p style={{ animationDelay: "-1.2s" }} className="levite mx-auto mt-4 max-w-xl text-balance text-base text-zinc-100 [text-shadow:0_2px_8px_#000] sm:text-lg">Glissez SeedBridge.jar dans plugins/, tapez /seed pair en jeu, puis écrivez ce que vous voulez. SeedAI l’applique sur votre serveur.</p>

            <div className="mx-auto mt-8 max-w-4xl shadow-2xl shadow-black/60 rounded-3xl border border-grass-500/30 bg-[#0b120c] p-4 text-left">
              <textarea aria-label="Votre demande" maxLength={500} value={prompt} onChange={(e) => setPrompt(e.target.value)}
                placeholder={typed} className="min-h-28 w-full sm:min-h-24 resize-none bg-transparent p-2 text-base outline-none placeholder:text-zinc-500" />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <p className="px-2 text-xs text-zinc-400 sm:mr-auto">{FREE_TOKENS} tokens offerts à l’inscription. Undo gratuit.</p>
                <a href="/SeedBridge.jar" download className="rounded-full border border-white/10 bg-[#0b120c] px-4 py-2.5 text-center text-sm hover:border-grass-500">↓ SeedBridge.jar gratuit</a>
                <GlowButton onClick={start} className="w-full sm:w-auto">Essayer en live</GlowButton>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {Object.entries(IDEAS).map(([name, text]) => (
                <button key={name} onClick={() => { setPrompt(text); setPreview(name); }} className="rounded-full border border-white/10 px-4 py-1.5 text-sm text-zinc-400 hover:border-grass-500 hover:text-white">{name}</button>
              ))}
            </div>
          </div>
        </section>


        <div className="overflow-clip rounded-3xl bg-[#050a06]">
        <section id="contenu" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-24 text-center">
          <h2 className={title}>Tout ça<br /><span className="text-grass-400">dans le zip.</span></h2>
          <div className="mt-8 flex justify-center gap-6 border-b border-white/10">
            {(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => (
              <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={`border-b-2 pb-3 font-medium ${tab === t ? "border-grass-400 text-white" : "border-transparent text-zinc-500"}`}>{t}</button>
            ))}
          </div>
          <p className="mx-auto mt-6 min-h-20 max-w-lg text-lg text-zinc-400">{TABS[tab]}</p>
        </section>

        <Steps />

        </div>

        <Pricing />

        <Faq />
      </main>
      <div className="mt-2 overflow-clip rounded-3xl bg-[#050a06] sm:mt-3">
        <FinalCta />
        <SiteFooter />
      </div>
    </div>
  );
}
