import cube from "@/assets/cube.webp";

// Pour un logo net : déposez le fichier dans public/hosts/ et ajoutez son chemin en 3e valeur.
const HOSTS: [name: string, domain: string, logo?: string][] = [
  ["MineStrator", "minestrator.com"], ["BisectHosting", "bisecthosting.com"], ["Shockbyte", "shockbyte.com"], ["Apex Hosting", "apexminecrafthosting.com"],
  ["PebbleHost", "pebblehost.com"], ["Hostinger", "hostinger.com"], ["OMGServ", "omgserv.com"], ["ScalaCube", "scalacube.com"],
];
const STEPS = ["Glissez SeedBridge.jar dans plugins/", "Tapez /seed pair en jeu", "Écrivez ce que vous voulez"];
const rowY = (i: number) => 12.5 + (i % 4) * 25;

export function Hosts() {
  return (
    <section id="hebergeurs" className="sky relative overflow-hidden rounded-3xl px-4 py-20 text-center">
      <i aria-hidden className="cloud left-[4%] top-16" /><i aria-hidden className="cloud right-[6%] top-40 scale-75" style={{ animationDelay: "-9s" }} />
      <h2 className="display relative text-4xl leading-tight !text-white [text-shadow:0_4px_0_rgb(10_50_110/.35)] sm:text-6xl">Gardez votre hébergeur.<br />On s’y branche.</h2>
      <p className="relative mx-auto mt-4 max-w-xl font-semibold text-white">Tout hébergeur Paper 1.21.4+ qui accepte votre plugin. Aternos refuse les plugins personnels.</p>

      <div className="relative mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-3 md:block md:h-[26rem]">
        <svg aria-hidden viewBox="0 0 1000 400" preserveAspectRatio="none" className="absolute inset-0 size-full max-md:hidden">
          {HOSTS.map(([name], i) => {
            const x = i < 4 ? 250 : 750, y = rowY(i) * 4;
            const d = `M500 200 C ${(500 + x) / 2} 200, ${(500 + x) / 2} ${y}, ${x} ${y}`;
            return (
              <g key={name} fill="none" vectorEffect="non-scaling-stroke">
                <path d={d} stroke="#fff" strokeWidth="6" opacity=".7" vectorEffect="non-scaling-stroke" />
                <path d={d} className="flux" stroke="#3d9e1f" strokeWidth="6" strokeDasharray="10 70" style={{ animationDelay: `${-i * 0.35}s` }} vectorEffect="non-scaling-stroke" />
              </g>
            );
          })}
        </svg>

        <div className="col-span-2 mx-auto grid size-28 place-items-center rounded-3xl border-t-[14px] border-grass-500 bg-white shadow-[0_8px_0_#3d7f1c,0_0_60px_10px_rgb(255_255_255/.8)] md:absolute md:inset-0 md:m-auto md:size-40">
          <img src={cube.src} alt="SeedAI" className="saute w-20 md:w-32" />
        </div>

        <ul className="contents">
          {HOSTS.map(([name, domain, logo], i) => (
            <li key={name} style={{ top: `${rowY(i)}%` }} className={`flex items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-[0_6px_0_#a9bdd6] transition hover:scale-105 md:absolute md:w-56 md:-translate-y-1/2 ${i < 4 ? "md:left-0" : "md:right-0"}`}>
              <img src={logo ?? `https://www.google.com/s2/favicons?domain=${domain}&sz=256`} alt="" width={32} height={32} className="size-8 shrink-0 rounded-md object-contain" />
              <span className="truncate text-sm font-bold text-[#14181f]">{name}</span>
            </li>
          ))}
        </ul>
      </div>

      <ol className="relative mx-auto mt-12 grid max-w-4xl gap-3 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s} className="rounded-2xl border-t-8 border-grass-500 bg-white px-4 py-3 text-sm font-semibold text-[#14181f] shadow-[0_5px_0_#a9bdd6]">
            <b className="mr-2 font-pixel text-green-700">{i + 1}</b>{s}
          </li>
        ))}
      </ol>
      <p className="relative mt-8 text-xs font-medium text-[#08254a]">Logos : marques de leurs propriétaires, sans affiliation avec SeedAI.</p>
    </section>
  );
}
