import cube from "@/assets/cube.webp";

const HILLS = [
  ["#101c14", "M0 190C110 215 220 205 340 150S520 100 650 165 860 215 1000 145 1240 120 1330 165 1400 140 1440 135"],
  ["#172a1b", "M0 250C130 235 210 300 380 270S600 180 760 215 980 290 1130 235 1330 190 1440 205"],
  ["#223a22", "M0 320C160 290 290 345 450 315S720 285 870 330 1150 345 1270 300 1390 290 1440 300"],
  ["#2b4426", "M0 385C180 355 330 395 520 380S830 345 1010 385 1300 400 1440 365"],
];
const COLUMNS = [
  ["Naviguer", [["Créer mon serveur", "/#creer"], ["Dans le zip", "/#contenu"], ["Comment ça marche", "/#etapes"], ["Mon pack", "/pack"]]],
  ["Ressources", [["PaperMC", "https://papermc.io"], ["Modrinth", "https://modrinth.com"], ["EULA Minecraft", "https://aka.ms/MinecraftEULA"]]],
] as const;

function Block({ className }: { className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 32 36" className={`absolute ${className}`}>
      <path d="M16 0l16 9-16 9L0 9z" fill="#77ad4f" />
      <path d="M0 9l16 9v18L0 27z" fill="#634629" />
      <path d="M32 9L16 18v18l16-9z" fill="#48321d" />
      <path d="M0 9l16 9 16-9v5l-5 3v4l-5 2v-3l-6 4-6-4v3l-5-2v-4l-5-3z" fill="#557f38" />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="overflow-hidden">
      <div className="relative h-[40rem]">
        <svg aria-hidden viewBox="0 0 1440 480" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[26rem] w-full">
          {HILLS.map(([color, d]) => <path key={color} d={`${d}V480H0Z`} fill={color} />)}
          <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#131f12" stopOpacity="0" /><stop offset="1" stopColor="#131f12" /></linearGradient>
          <rect y="300" width="1440" height="180" fill="url(#fade)" />
        </svg>
        <Block className="left-[9%] top-24 w-14 -rotate-6" />
        <Block className="right-[11%] top-16 w-10 rotate-6" />
        <Block className="right-[18%] top-64 w-16 max-sm:hidden" />
        <Block className="bottom-44 left-[17%] w-12" />
        <Block className="bottom-44 left-[calc(17%+3rem)] w-12 max-sm:hidden" />
        <Block className="bottom-32 right-[7%] w-9" />
        <div className="relative px-4 pt-28 text-center">
          <h2 className="text-5xl font-medium leading-[1.05] tracking-tight sm:text-7xl">
            Tout est <span className="font-pixel tracking-normal">prêt.</span><br />Lancez votre serveur.
          </h2>
          <p className="mt-6 text-zinc-400">Plugins, grades et réglages réunis dans un seul zip.</p>
        </div>
      </div>
      <div className="bg-[#131f12] px-4 pb-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap justify-between gap-10 pb-14">
            <a href="/" className="flex items-center gap-2 self-start font-pixel text-2xl">
              <img src={cube.src} alt="" className="size-10 mix-blend-lighten" />SeedAI
            </a>
            <div className="flex flex-wrap gap-x-20 gap-y-8 text-sm">
              {COLUMNS.map(([title, links]) => (
                <nav key={title} aria-label={title}>
                  <h3 className="mb-4 font-semibold">{title}</h3>
                  <ul className="space-y-3 text-zinc-400">
                    {links.map(([label, href]) => <li key={href}><a href={href} className="hover:text-white">{label}</a></li>)}
                  </ul>
                </nav>
              ))}
            </div>
          </div>
          <p className="border-t border-white/10 pt-6 text-xs text-zinc-400">© 2026 SeedAI. SeedAI n'héberge pas de serveurs et n'est pas affilié à Mojang ou Microsoft.</p>
        </div>
      </div>
    </footer>
  );
}
