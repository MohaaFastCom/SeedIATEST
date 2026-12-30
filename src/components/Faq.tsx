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
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 rounded-3xl bg-gradient-to-b from-[#e2f5d6] to-[#fafafa] to-30% px-4 py-20 text-zinc-900">
      <div className="mx-auto max-w-2xl">
        <div className="text-center">
          <p className="inline-block rounded-full border border-zinc-300 px-3 py-1 text-xs font-bold">FAQ</p>
          <h2 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">On vous <span className="cadre">répond</span></h2>
          <p className="mt-3 text-zinc-600">Ce qu’il faut savoir avant de brancher votre serveur.</p>
        </div>
        <div className="mt-10 space-y-2">
          {FAQ.map(([q, a], i) => (
            <details key={q} open={i === 0} className="group rounded-xl bg-[#ebf3e6] px-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                {q}
                <span aria-hidden className="text-xl text-zinc-500 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-zinc-600">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
