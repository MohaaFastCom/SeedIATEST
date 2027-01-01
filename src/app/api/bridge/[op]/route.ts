import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { admin } from "@/lib/server";
import { planSchema } from "@/lib/live/contract";

const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
// Ce qui existe en jeu, selon le plugin : contexte des prochaines retouches
const stateSchema = z.looseObject({ protocol: z.int(), revision: z.string().max(64) }).refine((v) => JSON.stringify(v).length < 100_000);
const ackSchema = z.object({ taskId: z.uuid(), index: z.int().min(0).max(7), ok: z.boolean(), message: z.string().max(200), done: z.boolean(), duplicate: z.boolean().optional(), state: stateSchema.optional().catch(undefined) });

export async function POST(req: Request, { params }: { params: Promise<{ op: string }> }) {
  const { op } = await params;
  const json = await req.json().catch(() => ({}));
  const db = admin();
  if (op === "pair") {
    const token = randomBytes(32).toString("hex");
    const { data } = await db.from("live_sessions").update({ token_hash: hash(token), code: null })
      .eq("code", String(json.code).toUpperCase()).gt("created_at", new Date(Date.now() - 600_000).toISOString()).select("id,server_id").maybeSingle();
    if (!data) return fail("Code invalide ou expiré.", 404);
    // Un seul plugin actif par serveur : les anciens jetons sont révoqués
    if (data.server_id) await db.from("live_sessions").update({ token_hash: null }).eq("server_id", data.server_id).neq("id", data.id);
    return NextResponse.json({ token });
  }
  const token = req.headers.get("authorization")?.replace("Bearer ", "") ?? "";
  const { data: s } = await db.from("live_sessions").select("id").eq("token_hash", hash(token))
    .gt("created_at", new Date(Date.now() - 30 * 86_400_000).toISOString()).maybeSingle();
  if (!s) return fail("Jeton invalide.", 401);
  // Écriture séparée : sans supabase/patch.sql, le plugin reste connecté
  const remember = async (state: object) => {
    const { error } = await db.from("live_sessions").update({ state }).eq("id", s.id);
    if (error) console.error("État non enregistré (exécuter supabase/patch.sql) :", error.message);
  };

  if (op === "poll") {
    await db.from("live_sessions").update({ seen_at: new Date().toISOString() }).eq("id", s.id);
    const state = stateSchema.safeParse(json?.state);
    if (state.success) await remember(state.data);
    const { data: next } = await db.from("live_tasks").select("id").eq("session_id", s.id).eq("status", "pending").order("created_at").limit(1).maybeSingle();
    if (!next) return NextResponse.json({ task: null });
    const { data: t } = await db.from("live_tasks").update({ status: "running" }).eq("id", next.id).eq("status", "pending").select("id,plan").maybeSingle();
    const plan = t && planSchema.safeParse(t.plan);
    return NextResponse.json({ task: t && plan?.success ? { id: t.id, revisionId: t.id, actions: plan.data.actions } : null });
  }
  if (op === "ack") {
    const a = ackSchema.safeParse(json);
    if (!a.success) return fail("Ack invalide.", 400);
    const { taskId, done, duplicate, state, ...step } = a.data;
    if (state) await remember(state);
    // Tâche redélivrée mais non rejouée : seul son statut est refermé, sans remboursement
    if (duplicate) {
      await db.from("live_tasks").update({ status: step.ok ? "done" : "failed" }).eq("id", taskId).eq("session_id", s.id).eq("status", "running");
      return NextResponse.json({ ok: true });
    }
    const { data: t } = await db.from("live_tasks").select("results").eq("id", taskId).eq("session_id", s.id).eq("status", "running").maybeSingle();
    if (!t) return fail("Tâche inconnue.", 404);
    await db.from("live_tasks").update({ results: [...t.results, step], status: done ? (step.ok ? "done" : "failed") : "running" }).eq("id", taskId);
    // Échec dès la première action : rien n'a été appliqué, les tokens sont rendus
    if (done && !step.ok && step.index === 0) await db.rpc("token_refund", { p_task: taskId });
    return NextResponse.json({ ok: true });
  }
  return fail("Route inconnue.", 404);
}
