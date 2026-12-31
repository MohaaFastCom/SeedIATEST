/** Coffre voxel qui s’ouvre et fait jaillir le contenu du zip */
import { Voxels } from "./HeroScene";

const ITEMS: Record<string, string[]> = {
  Plugins: ["EssentialsX", "LuckPerms", "WorldEdit", "Vault"],
  Grades: ["Admin", "Modo", "VIP", "Joueur"],
  Réglages: ["Difficulté", "PvP", "MOTD", "Slots"],
};
const POS = [[-150, -70], [-75, -150], [75, -150], [150, -70]];

export function ZipChest({ tab }: { tab: string }) {
  return (
    <div className="relative mx-auto mt-6 h-72 max-w-md">
      <div aria-hidden className="absolute inset-x-16 bottom-0 h-40 rounded-full bg-grass-400/30 blur-3xl" />
      <Voxels className="bottom-2 left-1/2 w-44 -translate-x-1/2" boxes={[[0, 0, 0, 12, 8, 6, "#a9713a"], [0, 0, 5.2, 12, 8, 0.8, "#3a2412"], [5, 8, 3.5, 2, 0.4, 2.5, "#d9d9d9"]]} />
      <Voxels key={`lid-${tab}`} className="couvercle bottom-[6.6rem] left-1/2 w-44 -translate-x-1/2" boxes={[[0, 0, 0, 12, 8, 2.5, "#bd8244"]]} />
      <ul key={tab}>
        {(ITEMS[tab] ?? []).map((name, i) => (
          <li key={name} className="jaillit absolute bottom-24 left-1/2 whitespace-nowrap rounded-xl border-t-[6px] border-grass-500 bg-white px-3 py-2 text-sm font-bold text-[#14181f] shadow-[0_4px_0_#3d7f1c]"
            style={{ "--x": `${POS[i][0] * 0.95}px`, "--y": `${POS[i][1]}px`, animationDelay: `${0.25 + i * 0.12}s, ${1 + i * 0.3}s` } as React.CSSProperties}>{name}</li>
        ))}
      </ul>
    </div>
  );
}
