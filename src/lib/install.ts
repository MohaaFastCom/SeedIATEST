import type { ServerFile } from "./types";

// Liste fermée de projets Modrinth : aucun .jar n'est choisi librement par l'IA
const BASE = ["luckperms", "essentialsx", "essentialsx-chat-module", "vaultunlocked"];
const OPTIONAL = ["worldedit", "worldguard", "griefprevention", "coreprotect", "dynmap"];

export function autoInstall(names: string[]) {
  const wanted = names.map((n) => n.toLowerCase().replace(/[^a-z]/g, ""));
  const extra = OPTIONAL.filter((s) => wanted.includes(s));
  if (extra.includes("worldguard") && !extra.includes("worldedit")) extra.push("worldedit");
  return [...BASE, ...extra];
}

export async function fetchJar(slug: string, version: string) {
  const query = new URLSearchParams({ loaders: '["paper","spigot","bukkit"]', game_versions: JSON.stringify([version]) });
  const res = await fetch(`https://api.modrinth.com/v2/project/${slug}/version?${query}`);
  if (!res.ok) throw new Error(slug);
  const list: { version_type: string; files: { url: string; filename: string; primary: boolean }[] }[] = await res.json();
  const release = list.find((v) => v.version_type === "release") ?? list[0];
  const file = release?.files.find((f) => f.primary) ?? release?.files[0];
  if (!file) throw new Error(slug);
  const jar = await fetch(file.url);
  if (!jar.ok) throw new Error(slug);
  return { name: file.filename, data: await jar.arrayBuffer() };
}

/** Grades prêts à l'emploi en stockage YAML (du JSON est aussi du YAML valide). */
export function luckPermsFiles(ranks: { id: string; label: string; color: string }[]): ServerFile[] {
  const list = ranks.slice(0, 6).map((r, i) => ({
    id: i === 0 ? "default" : r.id.toLowerCase().replace(/[^a-z0-9]/g, "") || `grade${i}`,
    label: r.label.replace(/[&§]/g, ""),
    color: /^[0-9a-f]$/i.test(r.color) ? r.color : "6",
  }));
  const player = ["home", "sethome", "delhome", "spawn", "tpa", "tpaccept", "tpdeny", "balance", "pay", "msg"].map((p) => `essentials.${p}`);
  const groups = list.map((r, i) => ({
    path: `plugins/LuckPerms/yaml-storage/groups/${r.id}.yml`,
    content: JSON.stringify({
      name: r.id,
      permissions: i === 0 ? player : i === list.length - 1 ? ["*"] : ["essentials.back", "essentials.hat"],
      parents: i === 0 ? [] : [list[i - 1].id],
      prefixes: [{ [`&${r.color}[${r.label}] `]: { priority: (i + 1) * 10 } }],
    }, null, 2),
  }));
  return groups.length ? [{ path: "plugins/LuckPerms/config.yml", content: "storage-method: yaml\n" }, ...groups] : [];
}
