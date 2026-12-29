"use client";
import { useEffect, useState } from "react";
import cube from "@/assets/cube.webp";
import type { SeedPack } from "@/lib/types";
import { downloadZip } from "@/lib/zip";
import { MotdPreview } from "./MotdPreview";

export function PackResult({ pack }: { pack: SeedPack }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const kind = pack.platform === "Fabric" ? "Mods" : "Plugins";
  const logs = [
    `Starting minecraft server version ${pack.minecraftVersion}`,
    "Loading properties",
    'Preparing level "world"',
    ...pack.plugins.map((p) => `[${p.name}] Enabling`),
    'Done! For help, type "help"',
  ];
  const online = step > logs.length;
  const file = pack.files.find((f) => f.path === open);

  // Démarrage simulé : une ligne de console à la fois
  useEffect(() => {
    if (!step || step > logs.length) return;
    const timer = setTimeout(() => setStep(step + 1), 450);
    return () => clearTimeout(timer);
  }, [step, logs.length]);

  async function download() {
    setBusy(true);
    try {
      const missing = await downloadZip(pack, setStatus);
      setStatus(missing.length ? `Zip créé, mais à ajouter à la main : ${missing.join(", ")}.` : "Zip créé.");
    } catch { setStatus("Le zip n’a pas pu être créé."); }
    finally { setBusy(false); }
  }

  const row = (active: boolean) => `block w-full truncate rounded-lg border px-3 py-2 text-left text-sm ${active ? "border-grass-400 bg-grass-500/10 text-white" : "border-white/10 text-zinc-300 hover:border-grass-500/50"}`;
  const card = "rounded-2xl border border-white/10 bg-[#0b120c] p-5";

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-3xl border border-grass-500/30 bg-[#0b120c] shadow-[0_0_60px_-20px_rgb(142_229_63/0.5)]">
        <header className="flex flex-wrap items-center gap-3 border-b border-white/10 p-4">
          <img src={cube.src} alt="" className="size-11" />
          <div className="mr-auto min-w-0">
            <h1 className="font-pixel text-2xl text-white">{pack.projectName}</h1>
            <p className="text-sm text-zinc-400">Serveur {pack.platform} {pack.minecraftVersion}</p>
          </div>
          <span role="status" className={`rounded-full border px-3 py-1 text-sm ${online ? "border-grass-400 text-grass-300" : step ? "border-amber-500 text-amber-300" : "border-white/15 text-zinc-300"}`}>● {online ? "En ligne (aperçu)" : step ? "Démarrage…" : "Hors ligne"}</span>
          <button type="button" onClick={() => { setOpen(null); setStep(step ? 0 : 1); }} className="rounded-full border border-grass-400 bg-black px-5 py-2.5 font-pixel text-white shadow-[0_0_18px_-4px_#8ee53f]">{step ? "■ Arrêter" : "▶ Démarrer"}</button>
          <button type="button" onClick={download} disabled={busy} className="rounded-full bg-grass-400 px-5 py-2.5 font-pixel text-black disabled:opacity-60">{busy ? "Préparation…" : "↓ Télécharger .zip"}</button>
        </header>
        {status && <p role="status" className="px-4 pt-3 text-sm text-amber-400">{status}</p>}
        <div className="grid gap-4 p-4 lg:grid-cols-[17rem_1fr]">
          <nav aria-label="Fichiers du serveur">
            <h2 className="mb-2 text-sm text-zinc-400">Fichiers du serveur</h2>
            <ul className="max-h-[26rem] space-y-1.5 overflow-auto">
              <li><button type="button" onClick={() => setOpen(null)} className={row(!file)}>▸ Console</button></li>
              {pack.files.map((f) => <li key={f.path}><button type="button" title={f.path} onClick={() => setOpen(f.path)} className={row(open === f.path)}>{f.path}</button></li>)}
            </ul>
          </nav>
          <div className="min-w-0">
            <h2 className="mb-2 text-sm text-zinc-400">{file ? file.path : "Console"}</h2>
            <pre className="h-[26rem] overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-black p-4 font-mono text-xs leading-6 text-zinc-300">
              {file ? file.content : <>
                <span className="text-zinc-500">Aperçu illustratif : SeedAI n’héberge pas votre serveur.{"\n"}</span>
                {logs.slice(0, Math.max(step - 1, 0)).map((l, i) => <span key={i} className={l.startsWith("Done") ? "text-grass-400" : ""}>[INFO] {l}{"\n"}</span>)}
              </>}
            </pre>
          </div>
        </div>
      </section>

      <section className={card}>
        <p className="mb-4 text-zinc-300">{pack.summary}</p>
        <MotdPreview name={pack.projectName} motd={pack.motd.formatted} />
      </section>

      <section className={card}>
        <h2 className="mb-3 font-pixel text-xl">{kind} recommandés</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {pack.plugins.map((p) => (
            <li key={p.name} className="rounded-xl border border-white/10 p-4 text-sm">
              <a href={p.officialUrl} target="_blank" rel="noreferrer" className="font-medium underline decoration-grass-500">{p.name}</a>
              <span className="ml-2 text-zinc-500">{p.category}</span>
              <p>{p.purpose}</p>
              <p className="text-zinc-500">{p.configNotes}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={card}>
        <h2 className="font-pixel text-xl text-amber-400">À vérifier avant de lancer</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>Décompressez le zip, envoyez les fichiers chez votre hébergeur, puis démarrez.</li>
          {pack.warnings.map((w, i) => <li key={i}>{w}</li>)}
        </ul>
      </section>
    </div>
  );
}
