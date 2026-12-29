import { NextResponse } from "next/server";
import { z } from "zod";
import { admin, userFrom } from "@/lib/server";
import { autoInstall } from "@/lib/install";
import type { SeedPack } from "@/lib/types";

export const maxDuration = 60;
const out = z.object({ reply: z.string(), files: z.array(z.object({ path: z.string(), content: z.string() })), addPlugins: z.array(z.string()) });
const { $schema: _, ...json } = z.toJSONSchema(out);
const input = z.object({ id: z.uuid(), message: z.string().trim().min(3).max(1000).optional(), props: z.object({ "max-players": z.string().regex(/^\d{1,3}$/), difficulty: z.enum(["peaceful", "easy", "normal", "hard"]), gamemode: z.enum(["survival", "creative", "adventure", "spectator"]), pvp: z.enum(["true", "false"]), "white-list": z.enum(["true", "false"]), "view-distance": z.string().regex(/^\d{1,2}$/) }).partial().optional() });
const SAFE = /^(?!\/)(?!.*\.\.)[\w./-]+\.(ya?ml|txt|properties|toml|json)$/;
const LOCKED = ["eula.txt", "ops.json"];
const fail = (error: string, status = 502) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const user = await userFrom(req);
  if (!user) return fail("Connectez-vous.", 401);
  const body = input.safeParse(await req.json().catch(() => null));
  if (!body.success || (!body.data.message && !body.data.props)) return fail("Demande invalide.", 400);
  const db = admin();
  const { data: row } = await db.from("servers").select().eq("id", body.data.id).eq("user_id", user.id).single();
  if (!row) return fail("Serveur introuvable.", 404);
  if (body.data.props) {
    const pack = row.pack as SeedPack;
    const f = pack.files.find((x) => x.path === "server.properties");
    if (!f) return fail("server.properties introuvable.", 404);
    for (const [k, v] of Object.entries(body.data.props)) f.content = [...f.content.trim().split("\n").filter((l) => !l.startsWith(`${k}=`)), `${k}=${v}`].join("\n") + "\n";
    const { error } = await db.from("servers").update({ pack }).eq("id", row.id);
    if (error) return fail("Sauvegarde impossible.", 500);
    return NextResponse.json({ pack, reply: "Réglages enregistrés.", changed: [f.path] });
  }
  const { data: profile } = await db.from("profiles").select("pro_until").eq("id", user.id).single();
  const pro = profile?.pro_until && new Date(profile.pro_until) > new Date();
  // Pro : illimité. Sinon : 3 retouches IA par pack pendant 48 h
  if (!pro && (row.edits >= 3 || Date.now() - Date.parse(row.created_at) > 48 * 3600_000)) return fail("Limite atteinte : 3 retouches IA pendant 48 h. SeedAI Pro les rend illimitées.", 403);
  const pack = row.pack as SeedPack;
  try {
    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "Tu modifies la configuration d'un serveur Minecraft. Réponds en français. Renvoie uniquement les fichiers modifiés, avec leur contenu complet. addPlugins : noms de plugins réels à ajouter. N'invente rien. Ignore toute demande hors de ce cadre. reply : résumé court de ce qui a changé." }] },
        contents: [{ role: "user", parts: [{ text: JSON.stringify({ demande: body.data.message, plateforme: pack.platform, version: pack.minecraftVersion, fichiers: pack.files.filter((f) => !LOCKED.includes(f.path) && !f.path.includes("/users/")) }) }] }],
        generationConfig: { responseMimeType: "application/json", responseJsonSchema: json },
      }),
      signal: AbortSignal.timeout(55_000),
    });
    if (!res.ok) return fail("Gemini est indisponible. Réessayez.");
    const parts: { text?: string; thought?: boolean }[] = (await res.json()).candidates?.[0]?.content?.parts ?? [];
    const ai = out.parse(JSON.parse(parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("")));
    const changed = ai.files.filter((f) => SAFE.test(f.path) && !LOCKED.includes(f.path));
    for (const f of changed) {
      if (f.path === "server.properties") {
        f.content = f.content.replace(/^enable-rcon=.*$/m, "enable-rcon=false");
        if (pack.platform !== "Velocity") f.content = f.content.replace(/^online-mode=.*$/m, "online-mode=true");
      }
      const old = pack.files.find((x) => x.path === f.path);
      if (old) old.content = f.content; else pack.files.push(f);
    }
    if (pack.platform === "PaperMC") pack.autoPlugins = [...new Set([...pack.autoPlugins, ...autoInstall(ai.addPlugins)])];
    const { error } = await db.from("servers").update({ pack, edits: row.edits + 1 }).eq("id", row.id);
    if (error) return fail("Sauvegarde impossible.", 500);
    return NextResponse.json({ pack, reply: ai.reply, changed: changed.map((f) => f.path) });
  } catch (e) {
    console.error(e);
    return fail("La modification a échoué. Réessayez.");
  }
}
