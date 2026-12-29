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
import { AuthModal } from "@/components/AuthModal";
import { supabase } from "@/lib/supabase";
import { Steps } from "@/components/Steps";
import { SeedThinking } from "@/components/SeedThinking";
import { ServerPreview } from "@/components/ServerPreview";
import { PLATFORMS, TONES, type GenerateRequest } from "@/lib/types";

const IDEAS = {
  "Survie médiévale": "Serveur survie pour 8 potes, ambiance médiévale, grades Joueur/VIP/Admin en doré, économie simple, anti-grief",
  "Créatif entre amis": "Serveur créatif pour 5 amis, grandes constructions, outils WorldEdit, grades Bâtisseur et Admin",
  "Survie chill": "Serveur survie tranquille pour 10 joueurs, homes, téléportation entre amis, carte web, anti-grief",
};
const TABS = {
  Plugins: "Avec PaperMC, les .jar compatibles avec votre version sont téléchargés depuis Modrinth et rangés dans plugins/.",
  Grades: "Les grades LuckPerms sont déjà créés avec leurs préfixes colorés. Indiquez votre pseudo et vous êtes admin.",
  Réglages: "server.properties, bukkit.yml et le message d'accueil coloré sont remplis selon votre description.",
};
const select = "rounded-full border border-white/10 bg-[#0b120c] px-4 py-2.5 text-base w-full sm:w-auto sm:text-sm";
const title = "font-pixel text-4xl leading-tight sm:text-5xl";

export default function Home() {
  const [form, setForm] = useState<GenerateRequest>({ prompt: "", version: "1.21.4", platform: "PaperMC", tone: "Épique", pseudo: "", acceptEula: false });
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const [typed, setTyped] = useState("");
  const [tab, setTab] = useState<keyof typeof TABS>("Plugins");
  const [preview, setPreview] = useState("Survie médiévale");
  const set = <K extends keyof GenerateRequest>(k: K, v: GenerateRequest[K]) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    const text = IDEAS["Survie médiévale"];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setTyped(text);
    let i = 0;
    const id = setInterval(() => { i = (i + 1) % (text.length + 40); setTyped(text.slice(0, i)); }, 55);
    return () => clearInterval(id);
  }, []);

  const [auth, setAuth] = useState(false);

  // Après connexion, relance la génération mise de côté
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const saved = session && localStorage.getItem("seedai-pending");
      if (!saved || document.hidden) return; // un seul onglet relance
      localStorage.removeItem("seedai-pending");
      const pending: GenerateRequest = JSON.parse(saved);
      setForm(pending); setAuth(false);
      setTimeout(() => generate(pending), 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function generate(input: GenerateRequest = form) {
    if (input.prompt.trim().length < 15) return setError("Décrivez votre serveur en 15 caractères minimum.");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { localStorage.setItem("seedai-pending", JSON.stringify(input)); setAuth(true); return; }
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(input) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error(data?.error ?? `Erreur serveur (${res.status}).`);
      sessionStorage.setItem("seedai-pack", JSON.stringify(data));
      setCreated(true); // l'animation se termine, puis on ouvre /pack
    } catch (e) {
      setError(e instanceof Error ? e.message : "Connexion impossible.");
    } finally { setLoading(false); dispatchEvent(new Event("credits")); }
  }

  return (
    <div className="bg-white p-2 sm:p-3">
      <SiteHeader active="creer" />
      <AuthModal open={auth} onClose={() => { setAuth(false); }} />
      <SeedThinking active={loading} error={!!error} prompt={form.prompt.trim()} target="#seed-logo" onFinished={() => router.push("/pack")} />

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
              <span className="levite block text-balance text-grass-400" style={{ animationDelay: "-0.6s" }}>prêt en <span className="cadre bg-grass-800 text-white">une phrase.</span></span>
            </h1>
            <p style={{ animationDelay: "-1.2s" }} className="levite mx-auto mt-4 max-w-xl text-balance text-base text-zinc-100 [text-shadow:0_2px_8px_#000] sm:text-lg">Décrivez-le. SeedAI réunit les plugins, les grades et les réglages dans un seul zip.</p>

            <div className="mx-auto mt-8 max-w-4xl shadow-2xl shadow-black/60 rounded-3xl border border-grass-500/30 bg-[#0b120c] p-4 text-left">
              <textarea aria-label="Votre idée de serveur" maxLength={2000} value={form.prompt} onChange={(e) => set("prompt", e.target.value)}
                placeholder={typed} className="min-h-28 w-full sm:min-h-24 resize-none bg-transparent p-2 text-base outline-none placeholder:text-zinc-500" />
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                <select aria-label="Version" className={select} value={form.version} onChange={(e) => set("version", e.target.value)}>
                  {["1.21.1", "1.21.4", "1.21.8", "1.21.11", "26.1", "26.2"].map((v) => <option key={v}>{v}</option>)}
                </select>
                <select aria-label="Plateforme" className={select} value={form.platform} onChange={(e) => set("platform", e.target.value as GenerateRequest["platform"])}>
                  {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
                </select>
                <select aria-label="Ton du message d'accueil" className={select} value={form.tone} onChange={(e) => set("tone", e.target.value as GenerateRequest["tone"])}>
                  {TONES.map((t) => <option key={t}>{t}</option>)}
                </select>
                <input aria-label="Votre pseudo Minecraft" placeholder="Pseudo (admin)" maxLength={16} className={`${select} sm:max-w-36`} value={form.pseudo} onChange={(e) => set("pseudo", e.target.value.trim())} />
                <GlowButton onClick={() => generate()} disabled={loading || created} className="col-span-2 mt-1 w-full sm:ml-auto sm:mt-0 sm:w-auto">
                  {loading ? "Préparation…" : "Créer mon serveur"}
                </GlowButton>
              </div>
              <label className="mt-3 flex gap-2 text-xs text-zinc-400">
                <input type="checkbox" className="accent-grass-500" checked={form.acceptEula} onChange={(e) => set("acceptEula", e.target.checked)} />
                <span>J'ai lu et j'accepte l'<a className="underline" href="https://aka.ms/MinecraftEULA" target="_blank" rel="noreferrer">EULA Minecraft</a></span>
              </label>
            </div>
            {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {Object.entries(IDEAS).map(([name, text]) => (
                <button key={name} onClick={() => { set("prompt", text); setPreview(name); }} className="rounded-full border border-white/10 px-4 py-1.5 text-sm text-zinc-400 hover:border-grass-500 hover:text-white">{name}</button>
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
