"use client";
import { useRef } from "react";
import { useAnimationFrame, useReducedMotion } from "framer-motion";
import cube from "@/assets/cube.webp";

// Pour un logo net : déposez le fichier dans public/hosts/ et ajoutez son chemin en 3e valeur.
const HOSTS: [name: string, domain: string, logo?: string][] = [
  ["MineStrator", "minestrator.com"], ["BisectHosting", "bisecthosting.com"], ["Shockbyte", "shockbyte.com"], ["Apex Hosting", "apexminecrafthosting.com"],
  ["PebbleHost", "pebblehost.com"], ["Hostinger", "hostinger.com"], ["OMGServ", "omgserv.com"], ["ScalaCube", "scalacube.com"],
];
const STEPS = ["Glissez SeedBridge.jar dans plugins/", "Tapez /seed pair en jeu", "Écrivez ce que vous voulez"];
const TILT = (-12 * Math.PI) / 180;
const ORBITES = [[43, 37], [27, 23]]; // rayons en % : grande puis petite

// Place l'hébergeur i à l'instant t : un sur deux par orbite, en sens opposés
function position(i: number, t: number) {
  const o = i % 2, [rx, ry] = ORBITES[o];
  const a = (Math.floor(i / 2) / 4 + o / 8 + t / (o ? -34000 : 48000)) * 2 * Math.PI;
  const x = rx * Math.cos(a), y = ry * Math.sin(a);
  return { left: `${(50 + x * Math.cos(TILT) - y * Math.sin(TILT)).toFixed(2)}%`, top: `${(50 + x * Math.sin(TILT) + y * Math.cos(TILT)).toFixed(2)}%` };
}

export function Hosts() {
  const icones = useRef<(HTMLLIElement | null)[]>([]);
  const calme = useReducedMotion();
  useAnimationFrame((t) => {
    if (!calme) icones.current.forEach((el, i) => el && Object.assign(el.style, position(i, t)));
  });
  return (
    <section id="hebergeurs" className="sky relative overflow-hidden rounded-3xl px-4 py-20 text-center">
      <i aria-hidden className="cloud left-[4%] top-16" /><i aria-hidden className="cloud right-[6%] top-40 scale-75" style={{ animationDelay: "-9s" }} />
      <h2 className="display relative text-4xl leading-tight !text-white [text-shadow:0_4px_0_rgb(10_50_110/.35)] sm:text-6xl">Gardez votre hébergeur.<br />On s’y branche.</h2>
      <p className="relative mx-auto mt-4 max-w-xl font-semibold text-white">Tout hébergeur Paper 1.21.4+ qui accepte votre plugin. Aternos refuse les plugins personnels.</p>

      <div className="relative mx-auto mt-8 aspect-square w-full max-w-4xl md:aspect-[2/1]">
        <div aria-hidden className="absolute inset-[15%] rounded-full bg-white/50 blur-3xl" />
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          {ORBITES.map(([rx, ry]) => <ellipse key={rx} cx="50" cy="50" rx={rx} ry={ry} transform="rotate(-12 50 50)" fill="none" stroke="#fff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" opacity=".85" />)}
        </svg>
        <div className="absolute inset-0 m-auto grid size-24 place-items-center rounded-3xl border-t-8 border-grass-500 bg-white shadow-[0_6px_0_#3d7f1c,0_0_50px_8px_rgb(255_255_255/.8)] md:size-36">
          <img src={cube.src} alt="SeedAI" className="saute w-16 md:w-28" />
        </div>
        <ul>
          {HOSTS.map(([name, domain, logo], i) => (
            <li key={name} ref={(el) => { icones.current[i] = el; }} style={position(i, 0)} title={name} className="absolute grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl bg-white shadow-[0_10px_24px_-6px_rgb(10_60_120/.45)] md:size-16">
              <img src={logo ?? `https://www.google.com/s2/favicons?domain=${domain}&sz=256`} alt={name} width={36} height={36} className="size-7 rounded-md object-contain md:size-9" />
            </li>
          ))}
        </ul>
      </div>
      <p className="relative mx-auto mt-4 max-w-xl text-balance text-sm font-semibold text-[#08254a]">{HOSTS.map(([name]) => name).join(", ")}</p>

      <ol className="relative mx-auto mt-10 grid max-w-4xl gap-3 md:grid-cols-3">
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
