// Serveur uniquement : utilise la clé service_role
import { createClient } from "@supabase/supabase-js";

export const admin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

export async function userFrom(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  return token ? (await admin().auth.getUser(token)).data.user : null;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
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

export async function credits(uid: string) {
  const { data: p } = await admin().from("profiles").select().eq("id", uid).single();
  const pro = p?.pro_until && new Date(p.pro_until) > new Date();
  return `${p?.free ?? 0} gratuit, ${p?.pack ?? 0} Pack Serveur${pro ? `, ${20 - p.pro_used}/20 Pro` : ""}`;
}

export const welcomeEmail = (to: string) => send(to, "Bienvenue sur SeedAI", "<p>Votre compte est prêt, avec 1 serveur offert.</p>");

export const packReadyEmail = async (to: string, uid: string, name: string, summary: string) =>
  send(to, "Votre pack SeedAI est prêt", `<h2>${esc(name)}</h2><p>${esc(summary)}</p>${link}<p>Crédits restants : ${await credits(uid)}</p>`);

/** À appeler depuis le webhook de paiement (signature vérifiée), à l'achat et à chaque renouvellement. */
export async function grantPurchase(uid: string, email: string, plan: "pack" | "pro", paymentId: string) {
  const { data, error } = await admin().rpc("grant_plan", { uid, plan, payment: paymentId });
  if (error) throw error;
  if (data) await send(email, plan === "pack" ? "Vos 5 packs sont disponibles" : "SeedAI Pro est actif", `<p>Merci. Crédits : ${await credits(uid)}</p>`);
}
