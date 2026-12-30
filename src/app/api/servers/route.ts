import { NextResponse } from "next/server";
import { z } from "zod";
import { admin, userFrom } from "@/lib/server";

const input = z.object({ id: z.uuid().optional(), name: z.string().trim().min(1, "Donnez un nom au serveur.").max(40, "40 caractères maximum.") });
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Sans id : crée un serveur. Avec id : le renomme. */
export async function POST(req: Request) {
  const user = await userFrom(req);
  if (!user) return fail("Connectez-vous.", 401);
  const body = input.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail(body.error.issues[0].message, 400);
  const { id, name } = body.data, db = admin();
  if (!id) {
    const { count } = await db.from("servers").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    if ((count ?? 0) >= 50) return fail("50 serveurs maximum.", 429);
  }
  const query = id ? db.from("servers").update({ name }).eq("id", id).eq("user_id", user.id) : db.from("servers").insert({ user_id: user.id, name });
  const { data, error } = await query.select("id").maybeSingle();
  if (error) {
    console.error("Serveurs / Supabase :", error.code, error.message);
    return fail("Enregistrement impossible. La migration supabase/tokens.sql a-t-elle été exécutée ?", 500);
  }
  return data ? NextResponse.json({ id: data.id }) : fail("Serveur introuvable.", 404);
}
