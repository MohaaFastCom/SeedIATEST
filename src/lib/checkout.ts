import { supabase } from "./supabase";
import type { OfferId } from "./tokens";

/** Ouvre le paiement Stripe (ou la gestion de l'abonnement si déjà abonné). Renvoie un message d'erreur. */
export async function startCheckout(plan: OfferId) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) { location.assign("/connexion"); return ""; }
  const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ plan }) });
  const data = await res.json().catch(() => ({}));
  if (!data.url) return (data.error as string) || "Paiement indisponible. Réessayez.";
  location.assign(data.url);
  return "";
}
