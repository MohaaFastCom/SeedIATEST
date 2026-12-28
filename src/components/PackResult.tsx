import { useState } from "react";
import type { SeedPack } from "@/lib/types";
import { downloadZip } from "@/lib/zip";
import { MotdPreview } from "./MotdPreview";
import { FileExplorer } from "./FileExplorer";

export function PackResult({ pack }: { pack: SeedPack }) {
  const [error, setError] = useState("");
  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="text-2xl font-semibold">{pack.projectName}</h2>
          <p className="text-sm text-orange-400">{pack.platform} {pack.minecraftVersion}</p>
          <p className="mt-2 text-zinc-400">{pack.summary}</p>
        </div>
        <button onClick={() => downloadZip(pack).catch(() => setError("Le zip n'a pas pu être créé."))}
          className="rounded-lg bg-orange-500 px-4 py-2 font-medium text-black">Télécharger le .zip</button>
      </div>
      {error && <p role="alert" className="text-red-400">{error}</p>}
      <MotdPreview name={pack.projectName} motd={pack.motd.formatted} />
      <FileExplorer files={pack.files} />
      <div>
        <h3 className="mb-2 text-lg font-medium">{pack.platform === "Fabric" ? "Mods" : "Plugins"} recommandés</h3>
        <ul className="divide-y divide-zinc-800 border-y border-zinc-800">
          {pack.plugins.map((p) => (
            <li key={p.name} className="py-3 text-sm">
              <a href={p.officialUrl} target="_blank" rel="noreferrer" className="font-medium underline decoration-orange-500">{p.name}</a>
              <span className="ml-2 text-zinc-500">{p.category}</span>
              <p>{p.purpose}</p>
              <p className="text-zinc-500">{p.configNotes}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl border border-amber-900 p-4">
        <h3 className="font-medium text-amber-400">À vérifier avant de lancer</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{pack.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
      </div>
    </section>
  );
}
