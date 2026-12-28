"use client";
import { useState } from "react";
import type { SeedPack } from "@/lib/types";
import { downloadZip } from "@/lib/zip";
import { GlowButton } from "./ui/glow-button";
import { MotdPreview } from "./MotdPreview";
import { FileExplorer } from "./FileExplorer";

export function PackResult({ pack }: { pack: SeedPack }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const missing = await downloadZip(pack, setStatus);
      setStatus(missing.length ? `Zip créé, mais à ajouter à la main : ${missing.join(", ")}.` : "Zip créé.");
    } catch { setStatus("Le zip n'a pas pu être créé."); }
    finally { setBusy(false); }
  }
  return (
    <section className="space-y-8">
      <div className="rounded-3xl border border-grass-500/30 bg-[#0b120c] p-6 text-center sm:p-10">
        <p className="text-sm text-grass-400">{pack.platform} {pack.minecraftVersion}</p>
        <h1 className="mt-2 font-pixel text-4xl sm:text-5xl">{pack.projectName}</h1>
        <p className="mx-auto mt-3 max-w-xl text-zinc-400">{pack.summary}</p>
        <div className="my-6 text-left"><MotdPreview name={pack.projectName} motd={pack.motd.formatted} /></div>
        <GlowButton onClick={download} disabled={busy} className="text-lg">{busy ? "Préparation…" : "Télécharger le .zip"}</GlowButton>
        <p className="mt-3 text-sm text-zinc-500">{pack.files.length} fichiers de configuration, {pack.plugins.length} {pack.platform === "Fabric" ? "mods" : "plugins"} conseillés</p>
        {status && <p role="status" className="mt-2 text-amber-400">{status}</p>}
      </div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {["Décompressez le zip.", "Envoyez les fichiers chez votre hébergeur.", "Démarrez le serveur et connectez-vous."].map((t, i) => (
          <li key={t} className="rounded-2xl border border-white/10 p-4"><span className="font-pixel text-2xl text-grass-400">{i + 1}</span><p className="mt-1 text-sm">{t}</p></li>
        ))}
      </ol>
      <div>
        <h3 className="mb-2 text-lg font-medium">{pack.platform === "Fabric" ? "Mods" : "Plugins"} recommandés</h3>
        <ul className="grid gap-3 sm:grid-cols-2">
          {pack.plugins.map((p) => (
            <li key={p.name} className="rounded-xl border border-white/10 bg-[#0b120c] p-4 text-sm">
              <a href={p.officialUrl} target="_blank" rel="noreferrer" className="font-medium underline decoration-grass-500">{p.name}</a>
              <span className="ml-2 text-zinc-500">{p.category}</span>
              <p>{p.purpose}</p>
              <p className="text-zinc-500">{p.configNotes}</p>
            </li>
          ))}
        </ul>
      </div>
      <details><summary className="mb-3 cursor-pointer text-lg font-medium">Voir les fichiers du zip</summary><FileExplorer files={pack.files} /></details>
      <div className="rounded-xl border border-amber-900 p-4">
        <h3 className="font-medium text-amber-400">À vérifier avant de lancer</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{pack.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
      </div>
    </section>
  );
}
