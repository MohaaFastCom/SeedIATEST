// Serveur uniquement : utilise la clé service_role
import { createClient } from "@supabase/supabase-js";
import { FREE_TOKENS, OFFERS, type OfferId } from "./tokens";

export const admin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

export async function userFrom(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  return token ? (await admin().auth.getUser(token)).data.user : null;
}

const link = `<p><a href="${process.env.SITE_URL}/dashboard">Ouvrir le dashboard</a></p>`;

async function send(to: string, subject: string, html: string) {
  if (!process.env.RESEND_API_KEY) return;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html }),
  }).catch(() => null);
  if (!res?.ok) console.error("Email non envoyé :", subject, res?.status);
}

export const welcomeEmail = (to: string) => send(to, "Bienvenue sur SeedAI", `<p>Votre compte est prêt, avec ${FREE_TOKENS} tokens offerts.</p>${link}`);

/** Webhook Stripe uniquement (signature vérifiée). La ref Stripe garantit un seul crédit par paiement. */
export async function grantTokens(uid: string, email: string | null, offer: OfferId, paymentId: string) {
  const { tokens } = OFFERS[offer];
  const { data, error } = await admin().rpc("token_move", { p_uid: uid, p_delta: tokens, p_reason: offer === "sub" ? "sub" : "pack", p_ref: `stripe:${paymentId}` });
  if (error) throw error;
  if (data && email) await send(email, "Vos tokens SeedAI sont disponibles", `<p>Merci. ${tokens} tokens ont été ajoutés à votre compte.</p>${link}`);
}
