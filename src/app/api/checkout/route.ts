import { NextResponse } from "next/server";
import Stripe from "stripe";
import { admin, userFrom } from "@/lib/server";
import { OFFERS } from "@/lib/tokens";

// Price IDs facultatifs, lus à l'exécution : sans eux, le prix est créé à la volée (le build ne dépend d'aucun)
const PRICE_ENV = { mini: "STRIPE_PRICE_MINI", pack: "STRIPE_PRICE_PACK", plus: "STRIPE_PRICE_PLUS", sub: "STRIPE_PRICE_SUB" } as const;

export async function POST(req: Request) {
  const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
  const user = await userFrom(req);
  if (!user?.email_confirmed_at) return fail("Connectez-vous avec un email vérifié.", 401);
  const { plan }: { plan?: unknown } = (await req.json().catch(() => null)) ?? {};
  if (plan !== "mini" && plan !== "pack" && plan !== "plus" && plan !== "sub") return fail("Offre inconnue.", 400);
  const key = process.env.STRIPE_SECRET_KEY, site = process.env.SITE_URL?.replace(/\/$/, "");
  if (!key || !site) return fail("Le paiement n'est pas encore configuré.", 503);
  try {
    const stripe = new Stripe(key);
    const { data: p, error } = await admin().from("profiles").select("pro_until,stripe_customer").eq("id", user.id).single();
    if (error) throw error;
    // Déjà abonné : pas de second abonnement, on ouvre la gestion (annulation, carte)
    if (plan === "sub" && p.stripe_customer && p.pro_until && new Date(p.pro_until) > new Date()) {
      const portal = await stripe.billingPortal.sessions.create({ customer: p.stripe_customer, return_url: `${site}/dashboard` });
      return NextResponse.json({ url: portal.url });
    }
    const offer = OFFERS[plan], price = process.env[PRICE_ENV[plan]]?.trim();
    const metadata = { uid: user.id, plan };
    const session = await stripe.checkout.sessions.create({
      mode: plan === "sub" ? "subscription" : "payment",
      line_items: [price ? { quantity: 1, price } : { quantity: 1, price_data: {
        currency: "eur",
        unit_amount: offer.cents,
        product_data: { name: offer.label },
        ...(plan === "sub" && { recurring: { interval: "month" as const } }),
      } }],
      ...(p.stripe_customer ? { customer: p.stripe_customer } : { customer_email: user.email }),
      metadata,
      ...(plan === "sub" && { subscription_data: { metadata } }),
      success_url: `${site}/dashboard?paiement=ok`,
      cancel_url: `${site}/dashboard`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error(e);
    return fail("Paiement indisponible. Réessayez.", 500);
  }
}
