"use client";
import { useEffect, useRef, useState } from "react";
import cube from "@/assets/cube.webp";
import logo from "@/assets/logo.webp";
import { PackResult } from "@/components/PackResult";
import { Rain, Terrain } from "@/components/Scenery";
import { PLATFORMS, TONES, type GenerateRequest, type SeedPack } from "@/lib/types";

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
const STEPS = [
  ["Décrivez", "Écrivez votre idée et choisissez la version."],
  ["Téléchargez", "Récupérez le zip préparé pour vous."],
  ["Jouez", "Déposez-le chez votre hébergeur Paper et démarrez."],
];
const select = "rounded-full border border-white/10 bg-[#0b120c] px-3 py-2 text-sm";
const button = "rounded-xl bg-grass-500 px-5 py-3 font-semibold text-black shadow-[0_4px_0_var(--color-grass-800)] hover:bg-grass-400 active:translate-y-1 active:shadow-none disabled:opacity-40";
const title = "font-pixel text-4xl leading-tight sm:text-5xl";

export default function Home() {
  const [form, setForm] = useState<GenerateRequest>({ prompt: "", version: "1.21.4", platform: "PaperMC", tone: "Épique", pseudo: "", acceptEula: false });
  const [pack, setPack] = useState<SeedPack | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [typed, setTyped] = useState("");
  const [tab, setTab] = useState<keyof typeof TABS>("Plugins");
  const result = useRef<HTMLDivElement>(null);
  const set = <K extends keyof GenerateRequest>(k: K, v: GenerateRequest[K]) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    const text = IDEAS["Survie médiévale"];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setTyped(text);
    let i = 0;
    const id = setInterval(() => { i = (i + 1) % (text.length + 40); setTyped(text.slice(0, i)); }, 55);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { if (pack) result.current?.scrollIntoView(); }, [pack]);

  async function generate() {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error(data?.error ?? `Erreur serveur (${res.status}).`);
      setPack(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Connexion impossible.");
    } finally { setLoading(false); }
  }

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-white/5 bg-[#050a06]/85 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <a href="#creer" className="flex items-center gap-2 font-pixel text-2xl">
            <img src={cube.src} alt="" className="size-10 mix-blend-lighten" />
            <span>Seed<span className="text-grass-400">AI</span></span>
          </a>
          <div className="hidden gap-7 text-sm text-zinc-400 md:flex">
            <a href="#contenu" className="hover:text-white">Dans le zip</a>
            <a href="#etapes" className="hover:text-white">Comment ça marche</a>
          </div>
          <a href="#creer" className="rounded-full bg-grass-500 px-4 py-2 text-sm font-semibold text-black">Tester gratuitement</a>
        </nav>
      </header>

      <main>
        <section id="creer" className="relative overflow-hidden">
          <Rain />
          <div className="relative mx-auto max-w-3xl px-4 pt-6 text-center">
            <img src={logo.src} alt="Logo SeedAI" className="mx-auto w-full max-w-sm mix-blend-lighten" />
            <h1 className="font-pixel text-4xl leading-tight sm:text-6xl">Décrivez votre serveur.<br /><span className="text-grass-400">On le prépare.</span></h1>
            <p className="mx-auto mt-4 max-w-md text-lg text-zinc-400">Plugins, grades et réglages Minecraft réunis dans un seul zip.</p>

            <div className="mt-8 rounded-3xl border border-grass-500/30 bg-[#0b120c] p-4 text-left shadow-[0_24px_80px_-30px_rgb(98_201_42/0.55)]">
              <textarea aria-label="Votre idée de serveur" maxLength={2000} value={form.prompt} onChange={(e) => set("prompt", e.target.value)}
                placeholder={typed} className="min-h-24 w-full resize-none bg-transparent p-2 text-lg outline-none placeholder:text-zinc-500" />
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Version" className={select} value={form.version} onChange={(e) => set("version", e.target.value)}>
                  {["1.21.1", "1.21.4", "1.21.8", "1.21.11", "26.1", "26.2"].map((v) => <option key={v}>{v}</option>)}
                </select>
                <select aria-label="Plateforme" className={select} value={form.platform} onChange={(e) => set("platform", e.target.value as GenerateRequest["platform"])}>
                  {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
                </select>
                <select aria-label="Ton du message d'accueil" className={select} value={form.tone} onChange={(e) => set("tone", e.target.value as GenerateRequest["tone"])}>
                  {TONES.map((t) => <option key={t}>{t}</option>)}
                </select>
                <input aria-label="Votre pseudo Minecraft" placeholder="Pseudo (admin)" maxLength={16} className={`${select} w-36`} value={form.pseudo} onChange={(e) => set("pseudo", e.target.value.trim())} />
                <button onClick={generate} disabled={loading || form.prompt.trim().length < 15} className={`${button} ml-auto`}>
                  {loading ? "Préparation…" : "Créer mon serveur"}
                </button>
              </div>
              <label className="mt-3 flex gap-2 text-xs text-zinc-400">
                <input type="checkbox" className="accent-grass-500" checked={form.acceptEula} onChange={(e) => set("acceptEula", e.target.checked)} />
                <span>J'ai lu et j'accepte l'<a className="underline" href="https://aka.ms/MinecraftEULA" target="_blank" rel="noreferrer">EULA Minecraft</a></span>
              </label>
            </div>
            {loading && <p role="status" className="mt-3 animate-pulse text-sm text-grass-300">Cela peut prendre jusqu'à une minute.</p>}
            {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {Object.entries(IDEAS).map(([name, text]) => (
                <button key={name} onClick={() => set("prompt", text)} className="rounded-full border border-white/10 px-4 py-1.5 text-sm text-zinc-400 hover:border-grass-500 hover:text-white">{name}</button>
              ))}
            </div>
          </div>

          <div aria-hidden className="absolute left-[5%] top-80 hidden w-52 -rotate-6 rounded-2xl border border-white/10 bg-[#0b120c] p-4 font-pixel xl:block">
            <p className="text-yellow-400">[Royaume]</p><p className="text-zinc-300">L'aventure commence !</p>
          </div>
          <div aria-hidden className="absolute right-[5%] top-96 hidden w-48 xl:block">
            {["Admin", "VIP", "Joueur"].map((g, i) => (
              <div key={g} className="-mt-3 rounded-xl border border-white/10 bg-[#0b120c] px-4 py-3 font-pixel text-yellow-400 shadow-xl" style={{ rotate: `${6 - i * 3}deg` }}>[{g}]</div>
            ))}
          </div>
          <div className="relative mt-10"><Terrain /></div>
        </section>

        {pack && <div ref={result} className="mx-auto max-w-4xl scroll-mt-20 px-4 py-12"><PackResult key={pack.files[0].content + pack.summary} pack={pack} /></div>}

        <section id="contenu" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-24 text-center">
          <h2 className={title}>Tout ça<br /><span className="text-grass-400">dans le zip.</span></h2>
          <div className="mt-8 flex justify-center gap-6 border-b border-white/10">
            {(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => (
              <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={`border-b-2 pb-3 font-medium ${tab === t ? "border-grass-400 text-white" : "border-transparent text-zinc-500"}`}>{t}</button>
            ))}
          </div>
          <p className="mx-auto mt-6 min-h-20 max-w-lg text-lg text-zinc-400">{TABS[tab]}</p>
        </section>

        <section id="etapes" className="mx-auto grid max-w-5xl scroll-mt-20 gap-4 px-4 pb-24 md:grid-cols-3">
          {STEPS.map(([name, text], i) => (
            <div key={name} className="rounded-2xl border border-white/10 bg-[#0b120c] p-6">
              <p className="font-pixel text-3xl text-grass-400">{i + 1}. {name}</p>
              <p className="mt-3 text-zinc-400">{text}</p>
            </div>
          ))}
        </section>

        <section className="border-y border-white/5 bg-[#08100a] px-4 py-20 text-center">
          <h2 className={title}>Tout est prêt.<br /><span className="text-grass-400">Lancez votre serveur.</span></h2>
          <a href="#creer" className={`${button} mt-8 inline-block`}>Créer mon serveur</a>
        </section>
      </main>
      <footer className="px-4 py-8 text-center text-sm text-zinc-500">SeedAI n'héberge pas de serveurs et n'est pas affilié à Mojang ou Microsoft.</footer>
    </>
  );
}
