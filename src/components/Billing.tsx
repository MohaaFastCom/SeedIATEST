"use client";
import { useEffect, useState } from "react";
import { startCheckout } from "@/lib/checkout";
import { supabase } from "@/lib/supabase";
import { OFFERS, TOKEN_COST, type OfferId } from "@/lib/tokens";

const box = "rounded-2xl border border-white/10 bg-white/[.04] p-5";
const btn = "w-full rounded-xl bg-grass-400 py-2.5 text-sm font-bold text-black shadow-[0_4px_0_#2c6a15] hover:bg-grass-300";
const ORES: [OfferId, string, string][] = [["mini", "Charbon", "#222"], ["pack", "Fer", "#e0ab8a"], ["plus", "Or", "#ffd83d"], ["sub", "Diamant", "#4ee6e0"]];

const Ore = ({ c }: { c: string }) => (
  <svg viewBox="0 0 40 44" className="size-12" aria-hidden>
    <path d="M20 0 40 11 20 22 0 11Z" fill="#a5a5a5" /><path d="M0 11 20 22V44L0 33Z" fill="#7d7d7d" /><path d="M40 11 20 22V44L40 33Z" fill="#5f5f5f" />
    {[[17, 7], [9, 10], [25, 12], [4, 20], [11, 31], [26, 25], [32, 30], [31, 18]].map(([x, y]) => <rect key={x + "-" + y} x={x} y={y} width="5" height="4" fill={c} />)}
  </svg>
);

export function Billing({ tokens = 0, subscribed }: { tokens?: number; subscribed?: boolean }) {
  const [msg, setMsg] = useState("");
  const buy = (id: OfferId) => startCheckout(id).then(setMsg);
  return (
    <div className="space-y-4">
      <section className={box}>
        <p className="text-sm text-zinc-400">{subscribed ? "Abonnement actif" : "Sans abonnement"}</p>
        <p className="my-2"><span className="display text-5xl">{tokens}</span> tokens, soit {Math.floor(tokens / TOKEN_COST)} demandes</p>
        <div className="h-3 border-2 border-black bg-black/50"><div className="h-full bg-grass-400" style={{ width: `${Math.min(100, tokens / 15)}%` }} /></div>
        {subscribed && <button className="mt-3 text-sm underline" onClick={() => buy("sub")}>Gérer mon abonnement</button>}
      </section>
      <p role="status" className="text-sm text-amber-200">{msg}</p>
      <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        {ORES.map(([id, name, color]) => {
          const o = OFFERS[id];
          return (
            <article key={id} className={`${box} flex flex-col gap-2 ${id === "pack" ? "!border-grass-400" : ""}`}>
              <div className="flex items-center gap-3"><Ore c={color} /><h3 className="font-pixel text-xl">{name}</h3></div>
              <p className="display text-4xl">{(o.cents / 100).toFixed(2).replace(".", ",")} €{id === "sub" && <span className="text-base"> / mois</span>}</p>
              <p>{o.tokens} tokens · {o.tokens / TOKEN_COST} demandes</p>
              <p className="mb-3 text-xs text-zinc-500">{(o.cents / o.tokens).toFixed(2).replace(".", ",")} € les 100 tokens</p>
              <button className={`${btn} mt-auto`} onClick={() => buy(id)}>{id === "sub" ? "S’abonner" : `Acheter ${o.tokens} tokens`}</button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function Referral() {
  const [s, setS] = useState<{ code: string; signups: number; paying: number; earned: number } | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => { supabase.rpc("referral_stats").then(({ data }) => setS(data)); }, []);
  const link = s ? `${location.origin}/?ref=${s.code}` : "…";
  return (
    <div className="max-w-2xl space-y-4">
      <h2 className="text-2xl font-semibold">10 % des tokens achetés par vos amis, pendant 12 mois</h2>
      <div className="flex gap-2">
        <input readOnly aria-label="Lien de parrainage" value={link} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3" />
        <button className={`${btn} !w-auto px-5`} disabled={!s} onClick={() => navigator.clipboard.writeText(link).then(() => { setCopied(true); localStorage.setItem("seedai-shared", "1"); })}>{copied ? "Copié ✓" : "Copier le lien"}</button>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[["Amis inscrits", s?.signups], ["Amis qui paient", s?.paying], ["Tokens gagnés", s?.earned]].map(([l, v]) => <div key={l} className={box}><p className="display text-3xl">{v ?? "…"}</p><p className="text-xs text-zinc-400">{l}</p></div>)}
      </div>
      <p className="text-sm text-zinc-400">Exemple : un ami achète 500 tokens, vous en recevez 50. Si vous publiez votre lien, indiquez « Publicité ».</p>
    </div>
  );
}

export function GettingStarted({ done, go }: { done: boolean[]; go: (view: number) => void }) {
  const steps: [string, number][] = [["Créer un serveur", 1], ["Connecter SeedBridge", 0], ["Envoyer une demande", 0], ["Inviter un ami", 5]];
  const all = [...done, typeof window !== "undefined" && !!localStorage.getItem("seedai-shared")];
  const n = all.filter(Boolean).length;
  return (
    <div className="space-y-2 lg:mt-auto">
      <button onClick={() => go(4)} className="w-full rounded-xl border border-grass-500 bg-grass-400/10 p-3 text-left text-white"><b>Recharger mes tokens</b><span className="block text-xs text-zinc-400">Packs dès 4,90 €</span></button>
      {n < 4 && <div className="rounded-xl border border-white/10 p-3">
        <p className="mb-2 flex justify-between font-semibold text-white">Bien démarrer<span>{n}/4</span></p>
        {steps.map(([label, v], i) => <button key={label} onClick={() => go(v)} className={`block py-1 text-left ${all[i] ? "line-through opacity-50" : ""}`}>{all[i] ? "✓" : "○"} {label}</button>)}
      </div>}
    </div>
  );
}
