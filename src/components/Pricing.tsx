"use client";
import { useState, type PointerEvent } from "react";
import { startCheckout } from "@/lib/checkout";
import { GlowButton } from "./ui/glow-button";
import { Ore, ORES } from "./Billing";
import { TOKEN_COST } from "@/lib/tokens";

export type PlanId = "decouverte" | "mini" | "pack" | "plus" | "sub";
type Plan = { id: PlanId; name: string; price: string; period: string; badge: string; cta: string; features: string[]; unit: string; lit: number; legend: string };

const PLANS: Plan[] = [
  { id: "decouverte", name: "Découverte", price: "0 €", period: "100 tokens offerts à l’inscription", badge: "Pour tester", cta: "Tester gratuitement",
    features: ["SeedBridge.jar gratuit", "Live Apply : constructions, gamerules, grades, titres, scoreboard", `Environ ${100 / TOKEN_COST} demandes à l’IA`, "Undo gratuit"],
    unit: "0,00 €", lit: 1, legend: "100 tokens inclus · 1 carré = 100 tokens" },
  { id: "mini", name: "Pack 300 tokens", price: "4,90 €", period: "Paiement unique", badge: "Petit budget", cta: "Acheter 300 tokens",
    features: ["Environ 30 demandes à l’IA", "Aucun abonnement", "Les tokens restent sur votre compte", "Demande refusée par l’IA : tokens rendus", "Undo gratuit"],
    unit: "1,63 €", lit: 3, legend: "300 tokens · 1 carré = 100 tokens" },
  { id: "pack", name: "Pack 500 tokens", price: "7,90 €", period: "Paiement unique", badge: "Le plus populaire", cta: "Acheter 500 tokens",
    features: [`Environ ${500 / TOKEN_COST} demandes à l’IA`, "Aucun abonnement", "Les tokens restent sur votre compte", "Demande refusée par l’IA : tokens rendus", "Undo gratuit"],
    unit: "1,58 €", lit: 5, legend: "500 tokens · 1 carré = 100 tokens" },
  { id: "plus", name: "Pack 800 tokens", price: "11,90 €", period: "Paiement unique", badge: "Grands projets", cta: "Acheter 800 tokens",
    features: ["Environ 80 demandes à l’IA", "Aucun abonnement", "Les tokens restent sur votre compte", "Demande refusée par l’IA : tokens rendus", "Undo gratuit"],
    unit: "1,49 €", lit: 8, legend: "800 tokens · 1 carré = 100 tokens" },
  { id: "sub", name: "Abonnement mensuel", price: "18,90 €", period: "par mois, sans engagement", badge: "Créateurs & Events", cta: "S’abonner",
    features: [`1 500 tokens chaque mois, environ ${1500 / TOKEN_COST} demandes`, "Annulable à tout moment", "Les tokens non utilisés sont conservés", "Demande refusée par l’IA : tokens rendus", "Undo gratuit"],
    unit: "1,26 €", lit: 15, legend: "1 500 tokens par mois · 1 carré = 100 tokens" },
];

const FAQ = [
  ["Combien coûte une demande ?", `${TOKEN_COST} tokens par demande à l’IA. L’annulation est gratuite, et une demande refusée n’est pas débitée.`],
  ["Puis-je annuler l’abonnement ?", "Oui, à tout moment depuis le dashboard, avec « Gérer mon abonnement »."],
  ["Est-ce que ça inclut l’hébergement ?", "Non. SeedAI agit sur votre serveur Paper, chez un hébergeur qui accepte les plugins."],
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
    <section id="pricing" className="sky relative scroll-mt-20 overflow-hidden rounded-3xl px-4 pb-52 pt-24 text-center">
      <i aria-hidden className="cloud left-[5%] top-24" /><i aria-hidden className="cloud right-[7%] top-48 scale-75" style={{ animationDelay: "-8s" }} />
      <div aria-hidden className="floor" />
      <div className="relative">
      <h2 className="display text-5xl text-white [text-shadow:0_4px_0_rgb(10_50_110/.35)] sm:text-7xl">Choisissez<br />votre pack.</h2>
      <p className="mx-auto mt-6 max-w-xl rounded-2xl bg-white px-5 py-3 font-semibold text-[#08254a] shadow-[0_4px_0_#a9bdd6]">SeedAI agit sur votre serveur via SeedBridge.jar, sans l’héberger.</p>
      <ul className="mx-auto mt-12 grid max-w-md gap-5 text-left sm:max-w-3xl sm:grid-cols-2 xl:max-w-7xl xl:grid-cols-4">
        {PLANS.filter((p) => p.id !== "decouverte").map((p) => {
          const hot = p.id === "pack", on = p.id === selected;
          return (
            <li key={p.id} onPointerMove={tilt} onPointerLeave={(e) => ((e.currentTarget.firstElementChild as HTMLElement).style.transform = "")}>
              <article className={`group relative flex h-full flex-col rounded-3xl border-4 border-t-[14px] bg-white p-6 text-[#14181f] transition duration-200 ${on ? "border-grass-500 shadow-[0_10px_0_#3d7f1c,0_28px_40px_-12px_rgb(10_60_120/.5)]" : "border-white border-t-grass-500 shadow-[0_10px_0_#a9bdd6]"}`}>
                <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(220px_circle_at_var(--x,50%)_var(--y,50%),rgb(180_245_106/0.14),transparent_70%)] opacity-0 transition-opacity group-hover:opacity-100" />
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className={`rounded-full px-3 py-1 ${hot ? "bg-grass-400 text-black" : "bg-zinc-100 text-zinc-700"}`}>{p.badge}</span>
                  {on && <span className="text-green-700">✓ Sélectionné</span>}
                </div>
                <div className="mt-5"><Ore c={ORES.find(([o]) => o === p.id)![2]} /></div>
                <h3 className="mt-2 text-lg font-bold">{p.name}</h3>
                <p className="mt-2 font-pixel text-5xl">{p.price}</p>
                <p className="mt-1 text-sm text-zinc-500">{p.period}</p>
                <div className="mt-5 rounded-2xl bg-[#eef8e8] p-4">
                  <p className="text-xs text-zinc-600">Les 100 tokens reviennent à</p>
                  <p className="mt-1 font-pixel text-3xl">{p.unit}</p>
                  <div aria-hidden className="mt-3 grid grid-cols-10 gap-1">
                    {Array.from({ length: 20 }, (_, i) => <span key={i} className={`aspect-square rounded-[3px] ${i < p.lit ? "border-t-4 border-grass-500 bg-[#8a5a33]" : "bg-[#d6e6cd]"}`} />)}
                  </div>
                  <p className="mt-3 text-xs text-zinc-600">{p.legend}</p>
                </div>
                <ul className="mb-8 mt-6 space-y-3 text-sm text-zinc-700">
                  {p.features.map((f) => <li key={f} className="flex gap-2"><span aria-hidden className="font-bold text-green-700">✓</span>{f}</li>)}
                </ul>
                <div className="relative mt-auto">
                  {hot
                    ? <GlowButton className="min-h-12 w-full !bg-grass-400 !shadow-[0_4px_0_#3d7f1c]" onClick={() => choose(p.id)}>{p.cta}</GlowButton>
                    : <button type="button" onClick={() => choose(p.id)} className="block-btn min-h-12 w-full">{p.cta}</button>}
                </div>
              </article>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={() => choose("decouverte")} className="mt-8 rounded-2xl bg-white px-6 py-3 font-semibold text-[#08254a] shadow-[0_4px_0_#a9bdd6]">100 tokens offerts à l’inscription · Tester gratuitement →</button>
      <p role="status" className="mt-4 min-h-6 text-sm font-semibold text-[#08254a]">{notice}</p>
      <p className="mt-2 text-sm font-medium text-[#08254a]">Paiement par CB, Apple Pay, etc. via Stripe. Abonnement sans engagement.</p>
      <div className="mx-auto mt-12 max-w-2xl space-y-2 text-left">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group rounded-2xl bg-white px-5 shadow-[0_4px_0_#a9bdd6]">
            <summary className="flex cursor-pointer list-none justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-green-700 transition-transform group-open:rotate-45">+</span></summary>
            <p className="pb-4 text-sm text-zinc-600">{a}</p>
          </details>
        ))}
      </div>
      </div>
    </section>
  );
}
