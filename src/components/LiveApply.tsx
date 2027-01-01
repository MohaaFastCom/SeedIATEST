"use client";
import { PLUGIN } from "@/lib/download";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { label, profileFor, SOFTWARE, MC_VERSIONS, type Action } from "@/lib/live/contract";
import { TOKEN_COST } from "@/lib/tokens";

export type Task = { id: string; prompt: string | null; status: string; created_at: string; plan: { summary: string; actions: Action[] }; results: { index: number; ok: boolean; message: string }[] };
export type LiveState = { tokens: number; subscribed: boolean; paired: boolean; online: boolean; code: string | null; tasks: Task[] };
export const STATUS: Record<string, string> = { generating: "Génération", pending: "En attente du serveur", running: "En cours", done: "Appliqué", failed: "Échec", rejected: "Refusée" };

const IDEAS: Record<string, [string, string][]> = {
  Construire: [["Arène en pierre", "Construis une arène en pierre de 20x5x20"], ["Lobby", "Construis un grand lobby médiéval"], ["Château", "Construis un château"], ["Maison", "Construis une maison en bois"]],
  "Mini-jeux": [["Parkour", "Crée un parkour de 30 sauts avec un menu à la boussole"], ["BedWars", "Ajoute un mini-jeu BedWars"], ["Spleef", "Ajoute un spleef"], ["Boutique", "Crée une boutique PNJ avec des pièces"]],
  Règles: [["Garder l’inventaire", "Garde l’inventaire à la mort"], ["Grade VIP", "Crée un grade VIP avec un préfixe doré"], ["Scoreboard", "Affiche un scoreboard des kills"], ["TAB", "Personnalise le TAB avec le nombre de joueurs"]],
};

const MAX_IMAGES = 3;
// Réduit l'image dans le navigateur : envoi léger (limite Vercel) et métadonnées retirées
async function shrink(file: File) {
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  for (let side = 1280; ; side *= 0.75) {
    const k = Math.min(1, side / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * k)); canvas.height = Math.max(1, Math.round(img.height * k));
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height); g.drawImage(img, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", 0.8);
    if (url.length < 1_300_000) return url;
  }
}

export async function api(path: string, body?: object) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(path, { method: body ? "POST" : "GET", headers: { Authorization: `Bearer ${data.session?.access_token}`, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? `Erreur serveur (${res.status}).`);
  return json;
}

type Props = { serverId: string; state: LiveState | null; ensureServer: () => Promise<string>; refresh: () => void };

export function LiveApply({ promo, serverId, state, ensureServer, refresh }: Props & { promo?: import("react").ReactNode }) {
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [replay, setReplay] = useState(false);
  const [tab, setTab] = useState("Construire");
  const [images, setImages] = useState<string[]>([]);

  const [software, setSoftware] = useState<(typeof SOFTWARE)[number]>("paper");
  const [mcVersion, setMcVersion] = useState<string>("1.21.4");
  const profile = profileFor(software, mcVersion);
  // Phrase saisie sur la page d'accueil avant d'arriver ici
  useEffect(() => {
    const saved = localStorage.getItem("seedai-prompt");
    if (saved) { setPrompt(saved.slice(0, 500)); localStorage.removeItem("seedai-prompt"); }
  }, []);
  useEffect(() => { setError(""); }, [serverId]);

  const run = async (fn: () => Promise<unknown>) => { setBusy(true); setError(""); try { await fn(); } catch (e) { setError((e as Error).message); } refresh(); setBusy(false); };
  const pair = () => run(async () => api("/api/live", { op: "pair", serverId: await ensureServer() }));
  const task = state?.tasks[0];
  const broke = !!state && state.tokens < TOKEN_COST;

  const add = async (files: Iterable<File>) => {
    const list = [...files].filter((x) => x.type.startsWith("image/")).slice(0, MAX_IMAGES - images.length);
    try { const next = await Promise.all(list.map(shrink)); setImages((old) => [...old, ...next].slice(0, MAX_IMAGES)); }
    catch { setError("Image illisible. Utilisez un PNG, JPEG ou WebP."); }
  };
  const ready = !busy && !!state?.online && !broke && profile.ready && (prompt.trim().length >= 3 || images.length > 0);
  const send = () => run(async () => {
    await api("/api/live", { op: "prompt", serverId, prompt: prompt.trim().length >= 3 ? prompt : "Inspire-toi de cette image", images, software, mcVersion });
    setImages([]);
  });

  return <section className="space-y-4">
    <div className="flex items-center gap-3 px-2 text-sm">
      <span role="status" className="mr-auto rounded-full border border-white/10 bg-white/5 px-3 py-1">{state?.online ? "🟢 Serveur connecté" : state?.paired ? "🟠 Hors ligne" : "⚪ Non appairé"}</span>
      {state?.paired && <button className="text-zinc-500 hover:text-white" disabled={busy} onClick={pair}>Nouveau code</button>}
      <button className="text-zinc-500 hover:text-white" onClick={() => setReplay(true)}>Ad Replay</button>
    </div>
    <div className="flex flex-wrap items-center gap-2 px-2 text-sm">
      <select aria-label="Logiciel serveur" className="rounded-xl border border-white/10 bg-zinc-900 px-3 py-2 text-white" value={software} onChange={(e) => setSoftware(e.target.value as typeof software)}>{SOFTWARE.map((x) => <option key={x}>{x}</option>)}</select>
      <select aria-label="Version Minecraft" className="rounded-xl border border-white/10 bg-zinc-900 px-3 py-2 text-white" value={mcVersion} onChange={(e) => setMcVersion(e.target.value)}>{MC_VERSIONS.map((x) => <option key={x}>{x}</option>)}</select>
      <span role="status" className={profile.ready ? "text-grass-400" : "text-amber-300"}>{profile.status}</span>
    </div>
    <div className="-mb-4 flex gap-1 pl-5">{Object.keys(IDEAS).map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)} className={`rounded-t-2xl px-4 py-2 text-sm font-medium ${tab === t ? "bg-[#dcf2d3]" : "bg-zinc-100 text-zinc-500"}`}>{t}</button>)}</div>
    <div className="halo-box" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}>
      <div className="rounded-[22px] bg-[#121613] p-3">
        <textarea className="w-full resize-none bg-transparent p-2 outline-none" rows={3} maxLength={500} value={prompt} onChange={(e) => setPrompt(e.target.value)} onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); add(e.clipboardData.files); } }} placeholder="Que voulez-vous changer ? Vous pouvez coller une capture d’écran." aria-label="Demande à l’IA" />
        {images.length > 0 && <div className="mb-3 flex gap-2 px-2">{images.map((src, i) => <div key={i} className="relative">
          <img src={src} alt={`Image jointe ${i + 1}`} className="size-16 rounded-xl border border-white/10 object-cover" />
          <button aria-label={`Retirer l’image ${i + 1}`} onClick={() => setImages(images.filter((_, j) => j !== i))} className="absolute -right-2 -top-2 size-6 rounded-full bg-zinc-900 text-white">×</button>
        </div>)}</div>}
        <div className="flex flex-wrap items-center gap-2">
          <label className="cursor-pointer rounded-xl border border-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/5 focus-within:outline-2">＋ Image
            <input type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" onChange={(e) => { add(e.target.files ?? []); e.target.value = ""; }} /></label>
          <button className="rounded-xl px-3 py-2 text-sm hover:bg-white/5 disabled:opacity-40" disabled={busy || !state?.online} onClick={() => run(() => api("/api/live", { op: "undo", serverId }))}>↶ Undo</button>
          <span className="ml-auto text-xs text-zinc-500">{TOKEN_COST} tokens</span>
          <button className="rounded-xl bg-grass-400 font-bold text-black hover:bg-grass-300 disabled:opacity-40 px-5 py-2 text-sm" disabled={!ready} onClick={send}>{busy ? "Un instant…" : "Appliquer"}</button>
        </div>
      </div>
    </div>
    {promo}
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{IDEAS[tab].map(([name, text]) => <button key={name} onClick={() => setPrompt(text)} className="rounded-2xl border border-white/10 bg-white/[.03] p-3 text-left hover:border-grass-500"><span className="block text-sm font-semibold">{name}</span><span className="line-clamp-2 text-xs text-zinc-500">{text}</span></button>)}</div>
    {broke && <p className="text-sm text-amber-300">Solde insuffisant. <a href="/#pricing" className="underline">Voir les offres</a></p>}
    {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    {state && !state.paired && <div className="space-y-3 rounded-2xl bg-white/[.04] p-5">
      <p className="font-semibold">Connectez votre serveur</p>
      <ol className="list-decimal pl-5 text-sm text-zinc-300">
        <li><a href={PLUGIN.url} download className="underline">Téléchargez SeedBridge.jar</a>, glissez-le dans <code>plugins/</code> et redémarrez.</li>
        <li>Générez un code.</li><li>En jeu, avec un compte OP, tapez la commande affichée.</li>
      </ol>
      <button className="rounded-xl bg-grass-400 font-bold text-black hover:bg-grass-300 disabled:opacity-40 px-4 py-2 text-sm" disabled={busy} onClick={pair}>Générer un code</button>
    </div>}
    {state?.code && <p className="rounded-2xl border border-grass-500 bg-grass-500/10 p-3 text-center"><span className="font-pixel">/seed pair {state.code}</span><span className="block text-xs text-zinc-500">Valable 10 minutes.</span></p>}
    {task && <div className="rounded-2xl border border-white/10 bg-white/[.03] p-4"><p className="mb-2 text-sm text-zinc-500">{task.plan.summary || task.prompt} ({STATUS[task.status] ?? task.status})</p>
      <ol className="space-y-2 border-l-2 border-grass-500 pl-4">{task.plan.actions.map((a, i) => { const r = task.results.find((x) => x.index === i);
        return <li key={i}>{r ? (r.ok ? "✅" : "❌") : task.status === "running" ? "⏳" : "▫️"} {label(a).replace(/&[0-9a-fk-or]/gi, "")}{r && <span className="block text-xs text-zinc-500">{r.message}</span>}</li>; })}</ol>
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
    <div className="grid-bg flex aspect-[9/16] h-full max-w-full flex-col justify-center gap-6 bg-[#17191f] p-6 text-center">
      <p className="rounded-lg bg-white p-2 font-bold text-black">Coder son serveur à la main, c'est fini</p>
      <p className="font-pixel text-4xl uppercase text-grass-400">{after > 0 ? (after > 60 ? "C'est live !" : "Application…") : typed.split(" ").pop()}</p>
      <p className="rounded-xl border border-white/20 bg-zinc-900 p-4 text-left text-white">{typed}▌</p>
      <ul className="min-h-24 space-y-2 text-left text-white">{STEPS.map((s, i) => after > (i + 1) * 18 && <li key={s}>✅ {s}</li>)}</ul>
      <p className="font-pixel text-grass-300">SeedAI</p>
    </div>
  </div>;
}
