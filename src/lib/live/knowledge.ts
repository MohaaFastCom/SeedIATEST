import type { SupabaseClient } from "@supabase/supabase-js";

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Joint à la consigne les fiches qui correspondent à la demande
export async function knowledge(db: SupabaseClient, prompt: string) {
  const { data, error } = await db.from("mc_knowledge").select("always,keywords,content");
  if (error || !data) {
    console.error("Fiches indisponibles :", error?.message);
    return "";
  }
  const words = plain(prompt).match(/[a-z0-9]{3,}/g) ?? [];
  const cards = data
    .map((c) => ({ ...c, score: (c.keywords as string[]).filter((k) => words.some((w) => w.startsWith(k))).length }))
    .filter((c) => c.always || c.score > 0)
    .sort((a, b) => Number(b.always) - Number(a.always) || b.score - a.score)
    .slice(0, 8);
  return "\nFiches de conception (des principes à réinterpréter, sans recopier leurs mots) :\n" + cards.map((c) => `- ${c.content}`).join("\n");
}
