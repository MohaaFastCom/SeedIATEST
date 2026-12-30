"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { label, type Action } from "@/lib/live/contract";
import { TOKEN_COST } from "@/lib/tokens";

export type Task = { id: string; prompt: string | null; status: string; created_at: string; plan: { summary: string; actions: Action[] }; results: { index: number; ok: boolean; message: string }[] };
export type LiveState = { tokens: number; subscribed: boolean; paired: boolean; online: boolean; code: string | null; tasks: Task[] };
export const STATUS: Record<string, string> = { generating: "Génération", pending: "En attente du serveur", running: "En cours", done: "Appliqué", failed: "Échec", rejected: "Refusée" };

const btn = "rounded-lg bg-grass-400 px-4 py-2 font-bold text-black disabled:opacity-40";
const ghost = "rounded-lg border border-white/20 px-4 py-2 disabled:opacity-40";
const IDEAS = [
  ["Arène en pierre", "Construis une arène en pierre de 20x5x20"],
  ["Garder l’inventaire", "Garde l’inventaire à la mort"],
  ["Grade VIP doré", "Crée un grade VIP avec un préfixe doré"],
  ["Scoreboard des kills", "Affiche un scoreboard des kills"],
];

export async function api(path: string, body?: object) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(path, { method: body ? "POST" : "GET", headers: { Authorization: `Bearer ${data.session?.access_token}`, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? `Erreur serveur (${res.status}).`);
  return json;
}

type Props = { serverId: string; state: LiveState | null; ensureServer: () => Promise<string>; refresh: () => void };

export function LiveApply({ serverId, state, ensureServer, refresh }: Props) {
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [replay, setReplay] = useState(false);

  // Phrase saisie sur la page d'accueil avant d'arriver ici
  useEffect(() => {
    const saved = localStorage.getItem("seedai-prompt");
    if (saved) { setPrompt(saved.slice(0, 500)); localStorage.removeItem("seedai-prompt"); }
  }, []);
  useEffect(() => setError(""), [serverId]);

  const run = async (fn: () => Promise<unknown>) => { setBusy(true); setError(""); try { await fn(); } catch (e) { setError((e as Error).message); } refresh(); setBusy(false); };
  const pair = () => run(async () => api("/api/live", { op: "pair", serverId: await ensureServer() }));
  const task = state?.tasks[0];
  const broke = !!state && state.tokens < TOKEN_COST;

  return <section className="mx-auto max-w-3xl space-y-4 rounded-2xl bg-[#050a06] p-5 text-zinc-100 [color-scheme:dark]">
    <div className="flex flex-wrap items-center gap-3">
      <h2 className="font-pixel mr-auto text-grass-400">LIVE APPLY</h2>
      <span role="status" className="text-sm">{state?.online ? "🟢 Serveur connecté" : state?.paired ? "🟠 Hors ligne" : "⚪ Non appairé"}</span>
      <button className="text-sm underline" onClick={() => setReplay(true)}>Ad Replay</button>
    </div>
    <p className="font-pixel text-center text-2xl">✦ Que voulez-vous changer ?</p>

    {state && !state.paired && <ol className="list-decimal space-y-1 rounded-lg border border-white/10 bg-white/5 py-3 pl-8 pr-3 text-sm text-zinc-300">
      <li><a href="/SeedBridge.jar" download className="underline hover:text-grass-400">Téléchargez SeedBridge.jar</a>, glissez-le dans <code>plugins/</code> et redémarrez.</li>
      <li>Cliquez sur « Générer un code ».</li>
      <li>En jeu, avec un compte OP, tapez la commande affichée.</li>
    </ol>}
    <div className="flex flex-wrap items-center gap-3">
      <button className={state?.paired ? ghost : btn} disabled={busy || !state} onClick={pair}>Générer un code</button>
      {state?.code && <p className="font-pixel rounded-lg border border-grass-500 px-3 py-2">/seed pair {state.code}</p>}
      {state?.code && <span className="text-xs text-zinc-400">Valable 10 minutes.</span>}
    </div>

    <textarea className="w-full rounded-lg border border-white/10 bg-white/5 p-3" rows={3} maxLength={500} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Une arène en pierre, garder l'inventaire et un titre de bienvenue" aria-label="Demande à l’IA" />
    <div className="flex flex-wrap gap-2">
      {IDEAS.map(([name, text]) => <button key={name} onClick={() => setPrompt(text)} className="rounded-full border border-white/10 px-3 py-1 text-sm text-zinc-400 hover:border-grass-500 hover:text-white">{name}</button>)}
    </div>
    <div className="flex flex-wrap items-center gap-3">
      <button className={btn} disabled={busy || !state?.online || broke || prompt.trim().length < 3} onClick={() => run(() => api("/api/live", { op: "prompt", serverId, prompt }))}>{busy ? "Un instant…" : "Appliquer"}</button>
      <button className={ghost} disabled={busy || !state?.online} onClick={() => run(() => api("/api/live", { op: "undo", serverId }))}>↶ Undo</button>
      <span className="text-xs text-zinc-400">{TOKEN_COST} tokens par demande. Undo gratuit.</span>
    </div>
    {broke && <p className="text-sm text-amber-300">Solde insuffisant. <a href="/#pricing" className="underline">Voir les offres</a></p>}
    {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    {task && <div><p className="mb-2 text-sm text-zinc-400">{task.plan.summary || task.prompt} ({STATUS[task.status] ?? task.status})</p>
      <ol className="space-y-2 border-l-2 border-grass-800 pl-4">{task.plan.actions.map((a, i) => { const r = task.results.find((x) => x.index === i);
        return <li key={i}>{r ? (r.ok ? "✅" : "❌") : task.status === "running" ? "⏳" : "▫️"} {label(a)}{r && <span className="block text-xs text-zinc-400">{r.message}</span>}</li>; })}</ol>
      {task.prompt && task.status === "failed" && task.results[0]?.ok === false && <p className="mt-2 text-sm text-amber-300">Rien n’a été appliqué : tokens rendus.</p>}</div>}
    {replay && <AdReplay close={() => setReplay(false)} />}
  </section>;
}

const DEMO = "Construis une arène, garde l'inventaire et annonce le PvP";
const STEPS = ["Arène 32×6×32", "keepInventory = true", "Titre « PVP TIME »"];
function AdReplay({ close }: { close: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setN((x) => (x + 1) % (DEMO.length + 90)), 45); return () => clearInterval(t); }, []);
  const typed = DEMO.slice(0, n), after = n - DEMO.length;
  return <div onClick={close} className="fixed inset-0 z-50 grid place-items-center bg-black">
    <div className="grid-bg flex aspect-[9/16] h-full max-w-full flex-col justify-center gap-6 bg-[#050a06] p-6 text-center">
      <p className="rounded-lg bg-white p-2 font-bold text-black">Coder son serveur à la main, c'est fini</p>
      <p className="font-pixel text-4xl uppercase text-grass-400">{after > 0 ? (after > 60 ? "C'est live !" : "Application…") : typed.split(" ").pop()}</p>
      <p className="rounded-xl border border-white/20 bg-zinc-900 p-4 text-left text-white">{typed}▌</p>
      <ul className="min-h-24 space-y-2 text-left text-white">{STEPS.map((s, i) => after > (i + 1) * 18 && <li key={s}>✅ {s}</li>)}</ul>
      <p className="font-pixel text-grass-300">SeedAI</p>
    </div>
  </div>;
}
