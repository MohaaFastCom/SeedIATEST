"use client";
import { useState, type PointerEvent } from "react";
import { GlowButton } from "./ui/glow-button";

export type PlanId = "decouverte" | "pack" | "pro";
type Plan = { id: PlanId; name: string; price: string; period: string; badge: string; cta: string; features: string[]; locked?: string };

const PLANS: Plan[] = [
  { id: "decouverte", name: "Découverte", price: "0 €", period: "Gratuit", badge: "Pour tester", cta: "Tester gratuitement",
    features: ["1 génération d’aperçu IA", "MOTD et liste des plugins recommandés", "Aperçu de la structure du .zip"],
    locked: "Téléchargement du .zip complet verrouillé (grades LuckPerms et .jar exclus)" },
  { id: "pack", name: "Pack Serveur", price: "7,90 €", period: "Paiement unique", badge: "Le plus populaire", cta: "Acheter 3 packs — 7,90 €",
    features: ["3 packs .zip complets prêts à poser", "Téléchargement auto des .jar compatibles depuis Modrinth (PaperMC)", "server.properties, bukkit.yml, eula.txt et guide d’installation", "Grades LuckPerms configurés sur mesure", "3 retouches ou régénérations IA par pack pendant 48 h"] },
  { id: "pro", name: "SeedAI Pro", price: "14,90 €", period: "par mois, abonnement", badge: "Créateurs & Events", cta: "Passer à Pro",
    features: ["Jusqu’à 20 packs .zip par mois (anti-abus)", "PaperMC, Fabric et Velocity", "Retouches et ajout de plugins illimités sur vos packs existants", "Historique et sauvegarde complète dans « Mon pack »", "Priorité sur la génération IA"] },
];

const FAQ = [
  ["Pourquoi 3 packs à 7,90 € ?", "Pour essayer plusieurs idées de serveur ou en refaire un plus tard. Chaque pack peut être retouché 3 fois pendant 48 h."],
  ["Puis-je annuler SeedAI Pro ?", "Oui, à tout moment : l’abonnement est sans engagement."],
  ["Est-ce que ça inclut l’hébergement ?", "Non. SeedAI prépare le zip, vous le déposez chez l’hébergeur de votre choix."],
];

function tilt(e: PointerEvent<HTMLLIElement>) {
  if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = e.currentTarget.getBoundingClientRect(), card = e.currentTarget.firstElementChild as HTMLElement;
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 7}deg) rotateY(${(x - 0.5) * 7}deg) translateY(-6px)`;
  card.style.setProperty("--x", `${x * 100}%`);
  card.style.setProperty("--y", `${y * 100}%`);
}

export function Pricing({ onSelectPlan, defaultPlanId = "pack" }: { onSelectPlan?: (planId: PlanId) => void; defaultPlanId?: PlanId }) {
  const [selected, setSelected] = useState<PlanId>(defaultPlanId);
  const [notice, setNotice] = useState("");

  function choose(id: PlanId) {
    setSelected(id);
    onSelectPlan?.(id);
    setNotice(id !== "decouverte" && !onSelectPlan ? "Le paiement ouvre bientôt." : "");
    if (id === "decouverte") document.getElementById("creer")?.scrollIntoView();
  }

  return (
    <section id="pricing" className="scroll-mt-20 rounded-3xl bg-[#050a06] px-4 py-24 text-center">
      <h2 className="font-pixel text-4xl leading-tight sm:text-5xl">Choisissez<br /><span className="text-grass-400">votre pack.</span></h2>
      <p className="mx-auto mt-6 max-w-xl rounded-2xl border border-grass-500/40 bg-grass-500/10 px-5 py-3 text-grass-300">SeedAI génère vos packs de configuration et plugins sans héberger votre serveur.</p>
      <ul className="mx-auto mt-12 grid max-w-md gap-5 text-left lg:max-w-5xl lg:grid-cols-3">
        {PLANS.map((p) => {
          const hot = p.id === "pack", on = p.id === selected;
          return (
            <li key={p.id} onPointerMove={tilt} onPointerLeave={(e) => ((e.currentTarget.firstElementChild as HTMLElement).style.transform = "")}>
              <article className={`group relative flex h-full flex-col rounded-3xl border p-6 transition duration-200 ${hot ? "bg-gradient-to-b from-[#163a0d] to-[#0b120c] to-60%" : "bg-[#0b120c]"} ${on ? "border-grass-400 shadow-[0_0_50px_-10px_rgb(142_229_63/0.6)]" : "border-white/10"}`}>
                {hot && <span aria-hidden className="halo" />}
                <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(220px_circle_at_var(--x,50%)_var(--y,50%),rgb(180_245_106/0.14),transparent_70%)] opacity-0 transition-opacity group-hover:opacity-100" />
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className={`rounded-full px-3 py-1 ${hot ? "bg-grass-400 text-black" : "border border-white/15 text-zinc-300"}`}>{p.badge}</span>
                  {on && <span className="text-grass-300">✓ Sélectionné</span>}
                </div>
                <h3 className="mt-6 text-lg font-semibold text-white">{p.name}</h3>
                <p className="mt-2 font-pixel text-5xl text-white">{p.price}</p>
                <p className="mt-1 text-sm text-zinc-400">{p.period}</p>
                <ul className="mb-8 mt-6 space-y-3 text-sm text-zinc-300">
                  {p.features.map((f) => <li key={f} className="flex gap-2"><span aria-hidden className="text-grass-400">✓</span>{f}</li>)}
                  {p.locked && <li className="flex gap-2 text-zinc-500"><span aria-hidden>✕</span>{p.locked}</li>}
                </ul>
                <div className="relative mt-auto">
                  {hot
                    ? <GlowButton className="w-full" onClick={() => choose(p.id)}>{p.cta}</GlowButton>
                    : <button type="button" onClick={() => choose(p.id)} className="min-h-12 w-full rounded-full border border-white/15 font-semibold text-white hover:border-grass-400">{p.cta}</button>}
                </div>
              </article>
            </li>
          );
        })}
      </ul>
      <p role="status" className="mt-4 min-h-6 text-sm text-grass-300">{notice}</p>
      <p className="mt-2 text-sm text-zinc-400">Paiement par CB, Apple Pay, etc. via Stripe ou LemonSqueezy. Sans engagement sur l’abonnement Pro.</p>
      <div className="mx-auto mt-12 max-w-2xl space-y-2 text-left">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group rounded-2xl border border-white/10 bg-[#0b120c] px-5">
            <summary className="flex cursor-pointer list-none justify-between gap-4 py-4 font-medium text-white [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-grass-400 transition-transform group-open:rotate-45">+</span></summary>
            <p className="pb-4 text-sm text-zinc-400">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
