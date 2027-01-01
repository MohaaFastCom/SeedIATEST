import Stripe from "stripe";
import { admin, grantTokens } from "@/lib/server";
import type { OfferId } from "@/lib/tokens";

// Seul endroit qui crédite un achat. Une erreur renvoie 500 : Stripe réessaie.
export async function POST(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY, secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key || !secret) return new Response("Stripe non configuré", { status: 503 });
  const stripe = new Stripe(key);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature")!, secret);
  } catch {
    return new Response("Signature invalide", { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object;
    if (s.mode === "payment" && s.payment_status === "paid" && ["mini", "pack", "plus"].includes(s.metadata?.plan ?? ""))
      await grantTokens(s.metadata!.uid, s.customer_details?.email ?? s.customer_email, s.metadata!.plan as OfferId, s.id);
  }
  // Premier mois et chaque renouvellement (pas les factures de prorata)
  if (event.type === "invoice.paid") {
    const invoice = event.data.object;
    const meta = invoice.parent?.subscription_details?.metadata;
    const renewal = invoice.billing_reason === "subscription_create" || invoice.billing_reason === "subscription_cycle";
    // « pro » : abonnements souscrits avant le passage aux tokens
    if (renewal && meta?.uid && (meta.plan === "sub" || meta.plan === "pro")) {
      const end = invoice.lines.data[0]?.period?.end;
      const until = new Date((end ? end * 1000 : Date.now() + 31 * 86_400_000) + 2 * 86_400_000);
      const { error } = await admin().from("profiles").update({ stripe_customer: invoice.customer as string, pro_until: until.toISOString() }).eq("id", meta.uid);
      if (error) throw error;
      await grantTokens(meta.uid, invoice.customer_email, "sub", invoice.id!);
    }
  }
  if (event.type === "customer.subscription.deleted") {
    const { error } = await admin().from("profiles").update({ pro_until: new Date().toISOString() }).eq("stripe_customer", event.data.object.customer as string);
    if (error) throw error;
  }
  return Response.json({ received: true });
}
