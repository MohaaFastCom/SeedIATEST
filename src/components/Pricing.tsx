"use client";
import { useState, type PointerEvent } from "react";
import { startCheckout } from "@/lib/checkout";
import { GlowButton } from "./ui/glow-button";

export type PlanId = "decouverte" | "pack" | "pro";
type Plan = { id: PlanId; name: string; price: string; period: string; badge: string; cta: string; features: string[]; unit: string; lit: number; legend: string };

const PLANS: Plan[] = [
  { id: "decouverte", name: "Découverte", price: "0 €", period: "Gratuit, 1 serveur offert pour tester", badge: "Pour tester", cta: "Tester gratuitement",
    features: ["1 pack .zip complet téléchargeable (grades LuckPerms & plugins inclus)", "Réglages du serveur et guide d’installation", "MOTD et liste des plugins recommandés"],
    unit: "0,00 €", lit: 1, legend: "1 serveur inclus · 1 carré = 1 serveur" },
  { id: "pack", name: "Pack Serveur", price: "7,90 €", period: "Paiement unique", badge: "Le plus populaire", cta: "Acheter 5 packs — 7,90 €",
    features: ["5 packs .zip complets prêts à poser", "Téléchargement auto des .jar compatibles depuis Modrinth (PaperMC)", "server.properties, bukkit.yml, eula.txt et guide d’installation", "Grades LuckPerms configurés sur mesure", "3 retouches ou régénérations IA par pack pendant 48 h"],
    unit: "1,58 €", lit: 5, legend: "5 serveurs inclus · 1 carré = 1 serveur" },
  { id: "pro", name: "SeedAI Pro", price: "14,90 €", period: "par mois, abonnement", badge: "Créateurs & Events", cta: "Passer à Pro",
    features: ["Jusqu’à 20 packs .zip par mois (anti-abus)", "PaperMC, Fabric et Velocity", "Retouches et ajout de plugins illimités sur vos packs existants", "Historique et sauvegarde complète dans « Mon pack »", "Priorité sur la génération IA"],
    unit: "0,75 €", lit: 20, legend: "20 serveurs par mois · 1 carré = 1 serveur" },
];

const FAQ = [
  ["Pourquoi 5 packs à 7,90 € ?", "Pour essayer plusieurs idées de serveur ou en refaire un plus tard. Chaque pack peut être retouché 3 fois pendant 48 h."],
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
    setNotice("");
    if (id !== "decouverte" && !onSelectPlan) startCheckout(id).then(setNotice);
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
                <div className="mt-5 rounded-2xl border border-[#22c55e]/25 bg-[#0a140d]/80 p-4">
                  <p className="text-xs text-zinc-400">Le serveur revient à</p>
                  <p className="mt-1 font-pixel text-3xl text-white">{p.unit}</p>
                  <div aria-hidden className="mt-3 grid grid-cols-10 gap-1">
                    {Array.from({ length: 20 }, (_, i) => <span key={i} className={`aspect-square rounded-[3px] ${i < p.lit ? "bg-[#4ade80] shadow-[0_0_8px_rgb(34_197_94/0.8)]" : "bg-[#1a2e22]/80"}`} />)}
                  </div>
                  <p className="mt-3 text-xs text-zinc-400">{p.legend}</p>
                </div>
                <ul className="mb-8 mt-6 space-y-3 text-sm text-zinc-300">
                  {p.features.map((f) => <li key={f} className="flex gap-2"><span aria-hidden className="text-grass-400">✓</span>{f}</li>)}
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
      <p className="mt-2 text-sm text-zinc-400">Paiement par CB, Apple Pay, etc. via Stripe. Sans engagement sur l’abonnement Pro.</p>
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
