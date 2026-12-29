import Stripe from "stripe";
import { admin, grantPurchase } from "@/lib/server";

// Seul endroit qui crédite un compte. Une erreur renvoie 500 : Stripe réessaie.
export async function POST(req: Request) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature")!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return new Response("Signature invalide", { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object;
    if (s.mode === "payment" && s.payment_status === "paid" && s.metadata?.plan === "pack")
      await grantPurchase(s.metadata.uid, s.customer_details?.email ?? s.customer_email!, "pack", s.id);
  }
  // Premier paiement Pro et chaque renouvellement
  if (event.type === "invoice.paid") {
    const invoice = event.data.object;
    const meta = invoice.parent?.subscription_details?.metadata;
    if (meta?.plan === "pro") {
      const { error } = await admin().from("profiles").update({ stripe_customer: invoice.customer as string }).eq("id", meta.uid);
      if (error) throw error;
      await grantPurchase(meta.uid, invoice.customer_email!, "pro", invoice.id!);
    }
  }
  if (event.type === "customer.subscription.deleted") {
    const { error } = await admin().from("profiles").update({ pro_until: new Date().toISOString() }).eq("stripe_customer", event.data.object.customer as string);
    if (error) throw error;
  }
  return Response.json({ received: true });
}
