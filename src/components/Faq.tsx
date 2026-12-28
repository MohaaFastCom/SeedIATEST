const FAQ = [
  ["Qu’est-ce qu’il y a dans le zip ?", "Les réglages du serveur, le message d’accueil, un modèle de grades et un guide. Avec PaperMC, les plugins sont aussi téléchargés depuis Modrinth et les grades LuckPerms sont créés."],
  ["Comment l’installer chez mon hébergeur ?", "Avec PaperMC : créez un serveur Paper, démarrez-le une fois puis arrêtez-le. Envoyez le zip à la racine, décompressez-le en remplaçant les fichiers, puis redémarrez."],
  ["Et avec Fabric ou Velocity ?", "Les plugins ou mods ne sont pas inclus automatiquement. Le guide du zip donne les pages où les télécharger."],
  ["Comment devenir administrateur ?", "Indiquez votre pseudo Minecraft avant de générer. S’il est introuvable, un message vous donne la commande à taper dans la console."],
  ["Les plugins marcheront-ils avec ma version ?", "Vérifiez chaque plugin sur sa page officielle. Si SeedAI ne trouve pas de fichier pour votre version, ce plugin n’est pas inclus."],
  ["SeedAI héberge-t-il mon serveur ?", "Non. Vous installez le zip chez l’hébergeur de votre choix. SeedAI n’est pas affilié à Mojang ou Microsoft."],
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 rounded-3xl bg-gradient-to-b from-[#e2f5d6] to-[#fafafa] to-30% px-4 py-20 text-zinc-900">
      <div className="mx-auto max-w-2xl">
        <div className="text-center">
          <p className="inline-block rounded-full border border-zinc-300 px-3 py-1 text-xs font-bold">FAQ</p>
          <h2 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">On vous <span className="cadre">répond</span></h2>
          <p className="mt-3 text-zinc-600">Ce qu’il faut savoir avant de lancer votre serveur.</p>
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
