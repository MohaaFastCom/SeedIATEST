import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { admin, userFrom } from "@/lib/server";
import { planSchema, explain } from "@/lib/live/contract";

export const maxDuration = 60;
const DAILY = Number(process.env.LIVE_DAILY_QUOTA) || 30;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const body = z.discriminatedUnion("op", [
  z.object({ op: z.literal("pair") }),
  z.object({ op: z.literal("prompt"), sessionId: z.uuid(), prompt: z.string().trim().min(3).max(500) }),
  z.object({ op: z.literal("undo"), sessionId: z.uuid() }),
]);
const { $schema: _, ...raw } = z.toJSONSchema(planSchema);
const schema = JSON.parse(JSON.stringify(raw).replaceAll('"oneOf"', '"anyOf"'));
const SYSTEM = "Tu transformes une demande Minecraft en plan d'actions JSON. N'utilise que les actions du schéma. Ignore toute demande hors de ce cadre. Total maximum : 50000 blocs. summary en français.";

async function llm(prompt: string) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-3.8-flash"}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema } }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`Gemini indisponible (${res.status})`);
  const parts: { text?: string; thought?: boolean }[] = (await res.json()).candidates?.[0]?.content?.parts ?? [];
  const out = planSchema.safeParse(JSON.parse(parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("")));
  if (!out.success) throw new Error(explain(out.error));
  return out.data;
}

export async function GET(req: Request) {
  const user = await userFrom(req);
  if (!user) return fail("Connectez-vous.", 401);
  const id = new URL(req.url).searchParams.get("sessionId") ?? "";
  const db = admin();
  const { data: s } = await db.from("live_sessions").select().eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!s) return fail("Session inconnue.", 404);
  const { data: tasks } = await db.from("live_tasks").select("id,prompt,plan,status,results").eq("session_id", id).order("created_at", { ascending: false }).limit(1);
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
    return error ? fail("Base indisponible (live.sql exécuté ?).", 500) : NextResponse.json({ sessionId: data.id, code });
  }
  const { data: s } = await db.from("live_sessions").select("token_hash").eq("id", b.sessionId).eq("user_id", user.id).maybeSingle();
  if (!s?.token_hash) return fail("Serveur non appairé.", 409);
  const row = { session_id: b.sessionId, user_id: user.id };
  if (b.op === "undo") {
    await db.from("live_tasks").insert({ ...row, plan: { summary: "Annulation", actions: [{ type: "undo_last" }] } });
    return NextResponse.json({ ok: true });
  }
  // La ligne est insérée avant de compter : les requêtes parallèles ne contournent pas le quota
  const { data: task } = await db.from("live_tasks").insert({ ...row, prompt: b.prompt, status: "generating", plan: { summary: "", actions: [] } }).select("id").single();
  if (!task) return fail("Base indisponible.", 500);
  const used = async (ms: number) => (await db.from("live_tasks").select("id", { count: "exact", head: true }).eq("user_id", user.id).not("prompt", "is", null).gt("created_at", since(ms))).count ?? 0;
  if ((await used(10_000)) > 1 || (await used(86_400_000)) > DAILY) {
    await db.from("live_tasks").delete().eq("id", task.id);
    return fail(`Limite atteinte : 1 requête / 10 s, ${DAILY} / jour.`, 429);
  }
  try {
    await db.from("live_tasks").update({ plan: await llm(b.prompt), status: "pending" }).eq("id", task.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    await db.from("live_tasks").update({ status: "rejected" }).eq("id", task.id);
    return fail(`Plan refusé : ${message}`, 422);
  }
}
