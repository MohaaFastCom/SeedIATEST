import type { SupabaseClient } from "@supabase/supabase-js";

// Dossier tiré de la base : version, modes, plans, plugins, commandes, interfaces, profils, fiches
export async function knowledge(db: SupabaseClient, prompt: string) {
  const { data, error } = await db.rpc("mc_context", { q: prompt });
  if (error || !data) {
    console.error("Base de connaissances indisponible :", error?.message);
    return "";
  }
  return `\nDOSSIER (à réinterpréter, ne jamais recopier) :\n${JSON.stringify(data).slice(0, 14000)}`;
}
