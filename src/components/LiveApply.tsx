"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { label, type Action } from "@/lib/live/contract";

type Task = { prompt: string | null; status: string; plan: { summary: string; actions: Action[] }; results: { index: number; ok: boolean; message: string }[] };
const btn = "rounded-lg bg-grass-400 px-4 py-2 font-bold text-black disabled:opacity-40";

async function api(init?: object, query = "") {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(`/api/live${query}`, { method: init ? "POST" : "GET", headers: { Authorization: `Bearer ${data.session?.access_token}`, "Content-Type": "application/json" }, body: init && JSON.stringify(init) });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error);
  return json;
}

export function LiveApply() {
  const [sessionId, setSession] = useState("");
  const [code, setCode] = useState("");
  const [state, setState] = useState<{ paired: boolean; online: boolean; task: Task | null }>({ paired: false, online: false, task: null });
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [replay, setReplay] = useState(false);

  useEffect(() => { setSession(localStorage.getItem("seedai-live") ?? ""); }, []);
  useEffect(() => {
    if (!sessionId) return;
    const t = setInterval(() => api(undefined, `?sessionId=${sessionId}`).then(setState).catch((e) => setError(e.message)), 1500);
    return () => clearInterval(t);
  }, [sessionId]);
  const run = async (fn: () => Promise<void>) => { setBusy(true); setError(""); try { await fn(); } catch (e) { setError((e as Error).message); } setBusy(false); };
  const pair = () => run(async () => { const r = await api({ op: "pair" }); localStorage.setItem("seedai-live", r.sessionId); setSession(r.sessionId); setCode(r.code); setState({ paired: false, online: false, task: null }); });
  const task = state.task;

  return <section className="mx-auto max-w-2xl space-y-4 rounded-2xl bg-[#050a06] p-5 text-zinc-100 [color-scheme:dark]">
    <div className="flex flex-wrap items-center gap-3">
      <h2 className="font-pixel mr-auto text-grass-400">LIVE APPLY</h2>
      <span className="text-sm">{state.online ? "🟢 Serveur connecté" : state.paired ? "🟠 Hors ligne" : "⚪ Non appairé"}</span>
      <button className="text-sm underline" onClick={() => setReplay(true)}>Ad Replay</button>
    </div>
    <button className={btn} disabled={busy} onClick={pair}>Générer un code</button>
    {code && !state.paired && <p className="font-pixel rounded-lg border border-grass-500 p-3">/seed pair {code}</p>}
    <textarea className="w-full rounded-lg border border-white/10 bg-white/5 p-3" rows={3} maxLength={500} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Une arène en pierre, garder l'inventaire et un titre de bienvenue" aria-label="Prompt" />
    <div className="flex gap-3">
      <button className={btn} disabled={busy || !state.online || prompt.trim().length < 3} onClick={() => run(async () => { await api({ op: "prompt", sessionId, prompt }); })}>{busy ? "Génération…" : "Appliquer"}</button>
      <button className="rounded-lg border border-white/20 px-4 py-2 disabled:opacity-40" disabled={busy || !state.online} onClick={() => run(async () => { await api({ op: "undo", sessionId }); })}>↶ Undo</button>
    </div>
    {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    {task && <div><p className="mb-2 text-sm text-zinc-400">{task.plan.summary} ({task.status})</p>
      <ol className="space-y-2 border-l-2 border-grass-800 pl-4">{task.plan.actions.map((a, i) => { const r = task.results.find((x) => x.index === i);
        return <li key={i}>{r ? (r.ok ? "✅" : "❌") : task.status === "running" ? "⏳" : "▫️"} {label(a)}{r && <span className="block text-xs text-zinc-400">{r.message}</span>}</li>; })}</ol></div>}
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
