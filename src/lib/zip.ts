import JSZip from "jszip";
import type { SeedPack } from "./types";

export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "serveur";

export async function downloadZip(pack: SeedPack) {
  const zip = new JSZip();
  for (const f of pack.files) zip.file(f.path, f.content);
  const url = URL.createObjectURL(await zip.generateAsync({ type: "blob" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `seedai-${slugify(pack.projectName)}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
