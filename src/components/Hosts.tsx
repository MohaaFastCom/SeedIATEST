import cube from "@/assets/cube.webp";

const RINGS = [
  { size: "56%", time: "30s", hosts: [["MineStrator", "minestrator.com"], ["BisectHosting", "bisecthosting.com"], ["Shockbyte", "shockbyte.com"]] },
  { size: "88%", time: "48s", hosts: [["Apex Hosting", "apexminecrafthosting.com"], ["PebbleHost", "pebblehost.com"], ["Hostinger", "hostinger.com"], ["OMGServ", "omgserv.com"], ["ScalaCube", "scalacube.com"]] },
];

export function Hosts() {
  return (
    <section id="hebergeurs" className="sky relative overflow-hidden rounded-3xl px-4 py-20 text-center text-white">
      <h2 className="display text-4xl leading-tight [text-shadow:0_4px_0_rgb(10_50_110/.35)] sm:text-6xl">On passe chez<br />votre hébergeur.</h2>
      <p className="mx-auto mt-4 max-w-xl font-semibold text-[#08254a]">Compatible avec les hébergeurs Paper 1.21.4+ qui acceptent les plugins. Aternos refuse les plugins personnels.</p>
      <div className="relative mx-auto mt-10 aspect-square w-full max-w-xl">
        {RINGS.map((r, n) => (
          <ul key={r.size} className="orbite absolute inset-0 m-auto rounded-full border-4 border-dashed border-white/60" style={{ width: r.size, height: r.size, animationDuration: r.time, animationDirection: n ? "reverse" : "normal" }}>
            {r.hosts.map(([name, domain], i) => {
              const a = (i / r.hosts.length) * 2 * Math.PI + n;
              return (
                <li key={domain} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${(50 + 50 * Math.cos(a)).toFixed(2)}%`, top: `${(50 + 50 * Math.sin(a)).toFixed(2)}%` }}>
                  {/* rotation inverse : le logo reste droit */}
                  <div className="orbite grid size-12 place-items-center rounded-xl border-t-[6px] border-grass-500 bg-white shadow-[0_5px_0_#a9bdd6] sm:size-16" style={{ animationDuration: r.time, animationDirection: n ? "normal" : "reverse" }}>
                    <img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`} alt={name} title={name} className="size-7 sm:size-9" />
                  </div>
                </li>
              );
            })}
          </ul>
        ))}
        <div className="absolute inset-0 m-auto grid size-24 place-items-center rounded-3xl bg-white shadow-[0_8px_0_#a9bdd6] sm:size-32">
          <img src={cube.src} alt="SeedAI" className="saute size-16 sm:size-24" />
        </div>
      </div>
      <p className="mt-8 text-xs font-medium text-[#08254a]">Logos : marques de leurs propriétaires, sans affiliation avec SeedAI.</p>
    </section>
  );
}
