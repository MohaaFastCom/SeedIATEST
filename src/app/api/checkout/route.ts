import { NextResponse } from "next/server";
import Stripe from "stripe";
import { admin, userFrom } from "@/lib/server";

export async function POST(req: Request) {
  const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
  const user = await userFrom(req);
  if (!user?.email_confirmed_at) return fail("Connectez-vous avec un email vérifié.", 401);
  const { plan } = await req.json().catch(() => ({}));
  if (plan !== "pack" && plan !== "pro") return fail("Offre inconnue.", 400);
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const site = process.env.SITE_URL!.replace(/\/$/, "");
    const { data: p, error } = await admin().from("profiles").select("pro_until,stripe_customer").eq("id", user.id).single();
    if (error) throw error;
    // Déjà abonné : pas de second abonnement, on ouvre la gestion (annulation, carte)
    if (plan === "pro" && p.stripe_customer && p.pro_until && new Date(p.pro_until) > new Date()) {
      const portal = await stripe.billingPortal.sessions.create({ customer: p.stripe_customer, return_url: `${site}/dashboard` });
      return NextResponse.json({ url: portal.url });
    }
    const metadata = { uid: user.id, plan };
    const session = await stripe.checkout.sessions.create({
      mode: plan === "pro" ? "subscription" : "payment",
      line_items: [{ quantity: 1, price_data: {
        currency: "eur",
        unit_amount: plan === "pro" ? 1490 : 790,
        product_data: { name: plan === "pro" ? "SeedAI Pro" : "Pack Serveur (5 packs)" },
        ...(plan === "pro" && { recurring: { interval: "month" as const } }),
      } }],
      ...(p.stripe_customer ? { customer: p.stripe_customer } : { customer_email: user.email }),
      metadata,
      ...(plan === "pro" && { subscription_data: { metadata } }),
      success_url: `${site}/dashboard?paiement=ok`,
      cancel_url: `${site}/#pricing`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error(e);
    return fail("Paiement indisponible. Réessayez.", 500);
  }
}
