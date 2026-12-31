"use client";
import { useState, type FormEvent } from "react";
import { FREE_TOKENS, TOKEN_COST } from "@/lib/tokens";

const FAQ = [
  ["SeedBridge est-il gratuit ?", "Oui. Le plugin SeedBridge.jar se télécharge librement. Seules les demandes à l’IA consomment des tokens."],
  ["Comment l’installer ?", "Glissez SeedBridge.jar dans le dossier plugins/ de votre serveur et redémarrez. Dans le dashboard, cliquez sur « Générer un code », puis tapez /seed pair CODE en jeu."],
  ["Quels hébergeurs sont compatibles ?", "Ceux qui font tourner Paper 1.21.4 ou plus récent et vous laissent ajouter un plugin, par exemple la MyBoxFree de MineStrator. Aternos refuse les plugins personnels. Fabric, Forge, Vanilla et Bedrock ne sont pas pris en charge."],
  ["Faut-il être OP ? Est-ce sûr ?", "La commande /seed est réservée aux OP. Le code d’appairage expire après 10 minutes, et l’appairage après 30 jours. SeedBridge n’exécute qu’une liste fermée d’actions, sans commande libre, et se connecte lui-même au site : aucun port à ouvrir."],
  ["Que peut faire l’IA en direct ?", "Des structures (maison, tour, mur, plateforme, arène) jusqu’à 50 000 blocs, des gamerules, des grades LuckPerms, des titres à l’écran et un scoreboard des kills ou des morts. Les grades nécessitent le plugin LuckPerms."],
  ["Comment fonctionnent les tokens ?", `Vous recevez ${FREE_TOKENS} tokens à la création du compte. Une demande coûte ${TOKEN_COST} tokens. Le pack ajoute 500 tokens pour 7,90 € en une fois, l’abonnement 1 500 tokens par mois pour 18,90 €. Les tokens non utilisés restent sur votre compte.`],
  ["Et si le résultat ne me plaît pas ?", "Cliquez sur Undo ou tapez /seed undo en jeu : la dernière opération est annulée, gratuitement. L’état précédent est enregistré sur votre serveur avant la modification. Un titre déjà affiché ne s’annule pas, et une zone contenant un coffre n’est pas modifiée."],
  ["Comment fonctionne la facturation ?", "Le paiement passe par Stripe : SeedAI ne voit pas votre numéro de carte. Le pack est payé une seule fois. L’abonnement se renouvelle chaque mois et s’annule depuis le dashboard."],
  ["SeedAI héberge-t-il mon serveur ?", "Non. Votre serveur reste chez votre hébergeur. SeedAI n’est pas affilié à Mojang ou Microsoft."],
  ["Faut-il ouvrir un port sur mon serveur ?", "Non. SeedBridge se connecte lui-même au site."],
  ["Mon appairage ne fonctionne plus, que faire ?", "Un code d’appairage expire après 10 minutes, et un appairage après 30 jours. Générez un nouveau code dans le dashboard, puis tapez /seed pair CODE en jeu."],
  ["Ai-je besoin de LuckPerms ?", "Seulement pour les grades. Ils nécessitent le plugin LuckPerms sur votre serveur."],
  ["Une demande refusée est-elle débitée ?", "Non, une demande refusée n’est pas débitée."],
  ["Les tokens non utilisés sont-ils perdus ?", "Non, ils restent sur votre compte."],
  ["Comment annuler l’abonnement ?", "À tout moment depuis le dashboard, avec « Gérer mon abonnement »."],
  ["Combien de demandes avec les tokens offerts ?", `Les ${FREE_TOKENS} tokens offerts permettent ${Math.floor(FREE_TOKENS / TOKEN_COST)} demandes à ${TOKEN_COST} tokens chacune.`],
  ["Mes coffres risquent-ils d’être écrasés ?", "Une zone qui contient un coffre n’est pas modifiée."],
  ["L’IA peut-elle lancer n’importe quelle commande ?", "Non. SeedBridge n’exécute qu’une liste fermée d’actions, sans commande libre."],
  ["Qui peut utiliser /seed en jeu ?", "La commande est réservée aux joueurs OP."],
];

const GROUPS: [label: string, questions: number[]][] = [["Installation", [0, 1, 2, 9, 10, 11, 8]], ["Facturation", [5, 7, 12, 13, 14, 15]], ["En jeu", [4, 6, 3, 16, 17, 18]]];
const field = "w-full rounded-xl border-2 border-zinc-200 px-4 py-3 text-sm outline-none focus:border-grass-500";

export function Faq() {
  const [tab, setTab] = useState(0);
  const [form, setForm] = useState(false);
  const [status, setStatus] = useState("");

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    setStatus("Envoi…");
    const res = await fetch("/api/contact", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(el))) }).catch(() => null);
    if (res?.ok) el.reset();
    setStatus(res?.ok ? "Message envoyé, on vous répond par mail." : res?.status === 429 ? "Trop de messages, réessayez dans 10 minutes." : "Le message n’est pas parti. Réessayez plus tard.");
  }

  return (
    <section id="faq" className="scroll-mt-20 rounded-3xl bg-gradient-to-b from-[#e2f5d6] to-[#fafafa] to-30% px-4 py-20 text-zinc-900">
      <div className="mx-auto max-w-4xl">
        <h2 className="display text-4xl leading-tight !text-zinc-900 sm:text-6xl">Une question ?</h2>
        <p className="mt-3 text-zinc-600">Choisissez un thème, ou écrivez-nous directement.</p>

        <div className="mt-10 flex flex-col gap-6 md:flex-row md:gap-10">
          <div className="flex gap-2 md:w-44 md:flex-col">
            {GROUPS.map(([label], i) => (
              <button key={label} onClick={() => setTab(i)} aria-pressed={tab === i} className={`flex-1 rounded-lg px-3 py-2 text-left text-sm md:flex-none ${tab === i ? "bg-white font-bold shadow-[0_4px_0_#3d7f1c]" : "text-zinc-500 hover:bg-white/60"}`}>{label}</button>
            ))}
          </div>
          <div key={tab} className="min-w-0 flex-1 space-y-1">
            {GROUPS[tab][1].map((n, i) => (
              <details key={n} name="faq" open={i === 0} className="group rounded-2xl px-4 open:bg-white open:shadow-[0_5px_0_#c9dfbb]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 font-medium [&::-webkit-details-marker]:hidden">
                  {FAQ[n][0]}
                  <span aria-hidden className="text-xl text-green-700 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-zinc-600">{FAQ[n][1]}</p>
              </details>
            ))}
          </div>
        </div>

        <button onClick={() => setForm(!form)} aria-expanded={form} className="block-btn mt-8 px-6 py-3">Contacter le support</button>
        {form && (
          <form onSubmit={send} className="mt-5 max-w-xl space-y-3 rounded-2xl border-t-8 border-grass-500 bg-white p-5 shadow-[0_6px_0_#c9dfbb]">
            <input name="email" type="email" required maxLength={200} placeholder="Votre adresse mail" aria-label="Votre adresse mail" className={field} />
            <textarea name="message" required minLength={5} maxLength={4000} rows={5} placeholder="Votre message" aria-label="Votre message" className={field} />
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            <button disabled={status === "Envoi…"} className="block-btn px-6 py-3">Envoyer</button>
            <p role="status" className="text-sm font-medium">{status}</p>
          </form>
        )}
      </div>
    </section>
  );
}
