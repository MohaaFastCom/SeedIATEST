// Barème unique pour l'UI, l'API et Stripe.
// Le cadeau d'inscription est aussi écrit dans supabase/tokens.sql : changez les deux ensemble.
export const FREE_TOKENS = 100;
/** Coût d'une demande à l'IA. L'Undo est gratuit. */
export const TOKEN_COST = 10;
export const OFFERS = {
  mini: { tokens: 300, cents: 549, label: "SeedAI : 300 tokens" },
  pack: { tokens: 500, cents: 790, label: "SeedAI : 500 tokens" },
  plus: { tokens: 800, cents: 1190, label: "SeedAI : 800 tokens" },
  sub: { tokens: 1500, cents: 1890, label: "SeedAI : 1 500 tokens par mois" },
} as const;
/** Part offerte au parrain (aussi dans supabase/parrainage.sql). */
export const REFERRAL_RATE = 0.2;
export type OfferId = keyof typeof OFFERS;
