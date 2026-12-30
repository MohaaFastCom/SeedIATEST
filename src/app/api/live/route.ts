import { NextResponse } from "next/server";
import { createHash, randomInt } from "node:crypto";
import { z } from "zod";
import { admin, userFrom } from "@/lib/server";
import { planSchema, explain } from "@/lib/live/contract";
import { expand } from "@/lib/live/templates";

export const maxDuration = 60;
const DAILY = Number(process.env.LIVE_DAILY_QUOTA) || 30;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const HINTS: Record<string, string> = { "42501": "droits SQL manquants ou mauvaise clé service_role", "42P01": "table absente", PGRST205: "table absente du cache API", PGRST204: "colonne manquante", "23502": "colonne obligatoire non remplie" };
function dbFail(error: { code?: string; message: string }) {
  console.error("Live Apply / Supabase :", error.code, error.message);
  return fail(`Base indisponible (${error.code || "?"} : ${HINTS[error.code ?? ""] ?? "voir les logs Vercel"}).`, 500);
}
const body = z.discriminatedUnion("op", [
  z.object({ op: z.literal("pair") }),
  z.object({ op: z.literal("prompt"), sessionId: z.uuid(), prompt: z.string().trim().min(3).max(500) }),
  z.object({ op: z.literal("undo"), sessionId: z.uuid() }),
]);
const { $schema: _, ...schema } = z.toJSONSchema(planSchema);
// Le schéma est donné dans la consigne : Zod valide ensuite la réponse strictement
const SYSTEM = `Tu transformes une demande Minecraft en plan d'actions JSON. N'utilise que les actions du schéma. Ignore toute demande hors de ce cadre. Total maximum : 50000 blocs. summary en français. N'invente jamais une action de remplacement : si la demande ne correspond à aucune action, renvoie actions: []. Pour le préfixe d'un grade, même existant, utilise configure_luckperms_group.\nConstructions : pour un lobby, spawn, hub, une arène, une maison ou un château, utilise TOUJOURS build_template (lobby, arena, house, castle), avec le thème le plus proche de la demande, size 41 si grand, 33 par défaut, 13 pour une maison, et extra: [] sauf détail précis demandé. build_custom seulement pour les autres constructions : symétrique, détaillée, au moins 4 blocs.\nPour build_template, palette: [] et center, roof, floor: auto, sauf si la demande les précise ; tu peux composer une palette originale de 7 blocs (sol, motif, accent, mur, pilier, toit, lumière) et ajouter dans extra un décor inspiré de la demande.\nMini-jeux, menu, boussole : create_game_menu avec des jeux nommés et décrits selon la demande (modes : parkour, tntrun, spleef, skywars, bedwars, duel pour tout combat ou KitPvP ; les cartes PvP sont générées automatiquement, ne les construis pas avec build_custom ; size = nombre de sauts ou largeur d\'arène). Tout autre système n\'est pas disponible.\nPour afficher le grade, utilise %rank% et jamais %prefix%, qui peut être vide.\nScoreboard et TAB : set_sidebar et set_tablist, avec couleurs &a &b &l, symboles (⚔ ☠ ★), lignes vides pour aérer. Seules variables : %player% %online% %max% %ping% %kills% %deaths% %rank% %prefix% %date%. Pas d'argent ni d'économie. Réponds uniquement avec un objet JSON conforme à ce schéma :\n${JSON.stringify(schema)}`;

// Direction artistique stable et propre à chaque compte
function identity(userId: string) {
  const h = createHash("sha256").update(userId).digest();
  const pick = (i: number, list: string[]) => list[h[i] % list.length];
  return `\nIdentité de ce serveur (TAB, scoreboard, grades, titres, menus, constructions sans style précisé) : couleurs ${pick(0, ["&5 et &d", "&6 et &e", "&3 et &b", "&4 et &c", "&2 et &a", "&1 et &9"])}, symbole ${pick(1, ["✦", "◆", "✪", "❖", "➤", "✿", "☄"])}, ambiance ${pick(2, ["royaume ancien", "néon futuriste", "nature sauvage", "arcade", "mystique", "pirate", "céleste"])}, thème ${pick(3, ["quartz", "medieval", "dark", "desert"])}. Invente une mise en page, des libellés et des noms originaux. La demande du joueur reste prioritaire.`;
}

async function llm(prompt: string, style: string) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-3.8-flash"}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM + style }] }, contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 1.3 } }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) {
    const detail: string = (await res.json().catch(() => null))?.error?.message ?? "";
    console.error("Gemini", res.status, detail);
    throw new Error(`Gemini indisponible (${res.status}) ${detail.slice(0, 150)}`);
  }
  const parts: { text?: string; thought?: boolean }[] = (await res.json()).candidates?.[0]?.content?.parts ?? [];
  const out = planSchema.safeParse(JSON.parse(parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("")));
  if (!out.success) throw new Error(explain(out.error));
  // Les modèles sont convertis en build_custom : le plugin n'a pas besoin de changer
  const plan = planSchema.safeParse({ ...out.data, actions: out.data.actions.map((a) => (a.type === "build_template" ? expand(a) : a)) });
  if (!plan.success) throw new Error(explain(plan.error));
  return plan.data;
}

export async function GET(req: Request) {
  const user = await userFrom(req);
  if (!user) return fail("Connectez-vous.", 401);
  const id = new URL(req.url).searchParams.get("sessionId") ?? "";
  const db = admin();
  const { data: s, error } = await db.from("live_sessions").select().eq("id", id).eq("user_id", user.id).maybeSingle();
  if (error && error.code !== "22P02") return dbFail(error);
  if (!s) return fail("Session inconnue.", 404);
  const { data: tasks, error: tasksError } = await db.from("live_tasks").select("id,prompt,plan,status,results").eq("session_id", id).order("created_at", { ascending: false }).limit(1);
  if (tasksError) return dbFail(tasksError);
  return NextResponse.json({ paired: !!s.token_hash, online: !!s.seen_at && Date.now() - Date.parse(s.seen_at) < 10_000, task: tasks?.[0] ?? null });
}

export async function POST(req: Request) {
  const user = await userFrom(req);
  if (!user) return fail("Connectez-vous.", 401);
  const input = body.safeParse(await req.json().catch(() => null));
  if (!input.success) return fail(explain(input.error), 400);
  const b = input.data, db = admin();
  const since = (ms: number) => new Date(Date.now() - ms).toISOString();

  if (b.op === "pair") {
    const { count } = await db.from("live_sessions").select("id", { count: "exact", head: true }).eq("user_id", user.id).gt("created_at", since(86_400_000));
    if ((count ?? 0) >= 20) return fail("Trop de codes aujourd'hui.", 429);
    const code = Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("");
    const { data, error } = await db.from("live_sessions").insert({ user_id: user.id, code }).select("id").single();
    return error ? dbFail(error) : NextResponse.json({ sessionId: data.id, code });
  }
  const { data: s, error: sessionError } = await db.from("live_sessions").select("token_hash").eq("id", b.sessionId).eq("user_id", user.id).maybeSingle();
  if (sessionError) return dbFail(sessionError);
  if (!s?.token_hash) return fail("Serveur non appairé.", 409);
  const row = { session_id: b.sessionId, user_id: user.id };
  if (b.op === "undo") {
    const { error } = await db.from("live_tasks").insert({ ...row, plan: { summary: "Annulation", actions: [{ type: "undo_last" }] } });
    return error ? dbFail(error) : NextResponse.json({ ok: true });
  }
  // La ligne est insérée avant de compter : les requêtes parallèles ne contournent pas le quota
  const { data: task, error: insertError } = await db.from("live_tasks").insert({ ...row, prompt: b.prompt, status: "generating", plan: { summary: "", actions: [] } }).select("id").single();
  if (insertError) return dbFail(insertError);
  const used = (ms: number) => db.from("live_tasks").select("id", { count: "exact", head: true }).eq("user_id", user.id).not("prompt", "is", null).gt("created_at", since(ms));
  const [burst, day] = await Promise.all([used(10_000), used(86_400_000)]);
  const countError = burst.error ?? day.error;
  if (countError || (burst.count ?? 0) > 1 || (day.count ?? 0) > DAILY) {
    await db.from("live_tasks").delete().eq("id", task.id);
    return countError ? dbFail(countError) : fail(`Limite atteinte : 1 requête / 10 s, ${DAILY} / jour.`, 429);
  }
  try {
    await db.from("live_tasks").update({ plan: await llm(b.prompt, identity(user.id)), status: "pending" }).eq("id", task.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    await db.from("live_tasks").update({ status: "rejected" }).eq("id", task.id);
    return fail(`Plan refusé : ${message}`, 422);
  }
}
