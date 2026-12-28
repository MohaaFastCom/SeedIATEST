import bloc from "@/assets/bloc.webp";

const SERVERS: Record<string, { name: string; motd: string; color: string; max: number }> = {
  "Survie médiévale": { name: "Royaume", motd: "L’aventure commence !", color: "#fa0", max: 8 },
  "Créatif entre amis": { name: "Atelier", motd: "Construisez en grand !", color: "#5ff", max: 5 },
  "Survie chill": { name: "Clairière", motd: "Prenez votre temps.", color: "#5f5", max: 10 },
};

/** Aperçu façon liste multijoueur */
export function ServerPreview({ idea }: { idea: string }) {
  const s = SERVERS[idea];
  return (
    <div role="group" aria-label="Aperçu de votre serveur" className="levite mx-auto mb-6 flex w-full max-w-md items-center gap-3 border-2 border-white/25 bg-black/70 p-2.5 text-left font-mc shadow-xl shadow-black/60">
      <img src={bloc.src} alt="" className="size-12 shrink-0 object-contain" />
      <div className="min-w-0 flex-1">
        <p className="text-lg text-white">{s.name}</p>
        <p className="truncate text-base" style={{ color: s.color }}>{s.motd}</p>
      </div>
      <div className="self-start text-right">
        <p className="text-sm text-zinc-400">0/{s.max}</p>
        <div aria-hidden className="mt-1 flex items-end justify-end gap-0.5">
          {[4, 6, 8, 10, 12].map((h) => <span key={h} className="w-1 bg-grass-400" style={{ height: h }} />)}
        </div>
      </div>
    </div>
  );
}
