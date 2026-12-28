import JSZip from "jszip";
import { fetchJar } from "./install";
import type { SeedPack } from "./types";

export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "serveur";

export async function downloadZip(pack: SeedPack, onStatus: (s: string) => void) {
  const zip = new JSZip();
  for (const f of pack.files) zip.file(f.path, f.content);
  const missing: string[] = [];
  for (const slug of pack.autoPlugins) {
    onStatus(`Téléchargement de ${slug}…`);
    try {
      const jar = await fetchJar(slug, pack.minecraftVersion);
      zip.file(`plugins/${jar.name}`, jar.data);
    } catch { missing.push(slug); }
  }
  const url = URL.createObjectURL(await zip.generateAsync({ type: "blob" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `seedai-${slugify(pack.projectName)}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return missing;
}
