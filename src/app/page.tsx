"use client";
import { useState } from "react";
import { PackResult } from "@/components/PackResult";
import { PLATFORMS, TONES, type GenerateRequest, type SeedPack } from "@/lib/types";

const EXAMPLE = "Serveur survie Paper 1.21 pour 8 potes, ambiance médiévale, grades Joueur/VIP/Admin en doré, économie simple, règles anti-grief";
const field = "w-full rounded-lg border border-zinc-800 bg-[#09090b] p-2";

export default function Home() {
  const [form, setForm] = useState<GenerateRequest>({ prompt: "", version: "1.21.4", platform: "PaperMC", tone: "Épique", pseudo: "", acceptEula: false });
  const [pack, setPack] = useState<SeedPack | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof GenerateRequest>(k: K, v: GenerateRequest[K]) => setForm((f) => ({ ...f, [k]: v }));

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
    <main className="mx-auto max-w-4xl space-y-10 px-4 py-12">
      <header>
        <h1 className="text-4xl font-semibold tracking-tight">SeedAI</h1>
        <p className="mt-2 text-zinc-400">Décrivez votre serveur Minecraft, récupérez sa configuration. Vous l'hébergez où vous voulez.</p>
      </header>
      <div className="space-y-4 rounded-2xl border border-zinc-800 bg-[#111114] p-5">
        <label className="block">Votre serveur
          <textarea className={`${field} mt-1 min-h-32`} maxLength={2000} value={form.prompt} onChange={(e) => set("prompt", e.target.value)} />
        </label>
        <button onClick={() => set("prompt", EXAMPLE)} className="text-left text-sm text-zinc-400 hover:text-orange-400">Essayer : « {EXAMPLE} »</button>
        <div className="grid gap-3 sm:grid-cols-3">
          <label>Version
            <input className={field} list="versions" value={form.version} onChange={(e) => set("version", e.target.value)} />
            <datalist id="versions">{["1.21.1", "1.21.4", "1.21.8", "1.21.11", "26.1", "26.2"].map((v) => <option key={v} value={v} />)}</datalist>
          </label>
          <label>Plateforme
            <select className={field} value={form.platform} onChange={(e) => set("platform", e.target.value as GenerateRequest["platform"])}>
              {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label>Ton du MOTD
            <select className={field} value={form.tone} onChange={(e) => set("tone", e.target.value as GenerateRequest["tone"])}>
              {TONES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>
        <label className="block">Votre pseudo Minecraft (pour être admin, facultatif)
          <input className={field} maxLength={16} value={form.pseudo} onChange={(e) => set("pseudo", e.target.value.trim())} />
        </label>
        <label className="flex gap-2 text-sm">
          <input type="checkbox" checked={form.acceptEula} onChange={(e) => set("acceptEula", e.target.checked)} />
          <span>J'ai lu et j'accepte l'<a className="underline" href="https://aka.ms/MinecraftEULA" target="_blank" rel="noreferrer">EULA Minecraft</a></span>
        </label>
        <button onClick={generate} disabled={loading || form.prompt.trim().length < 15}
          className="w-full rounded-lg bg-orange-500 py-3 font-semibold text-black disabled:opacity-40">
          {loading ? "Génération en cours…" : "Générer avec SeedAI"}
        </button>
        {loading && <p role="status" className="animate-pulse text-sm text-zinc-400">L'IA prépare vos fichiers, cela peut prendre jusqu'à une minute.</p>}
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      </div>
      {pack && <PackResult key={pack.files[0].content + pack.summary} pack={pack} />}
    </main>
  );
}
