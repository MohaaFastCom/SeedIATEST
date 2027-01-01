"use client";
import { useEffect, useState } from "react";
import { startCheckout } from "@/lib/checkout";
import { supabase } from "@/lib/supabase";
import { OFFERS, REFERRAL_RATE, TOKEN_COST, type OfferId } from "@/lib/tokens";

const box = "rounded-3xl border border-white/[.07] bg-white/[.03] p-5";
const btn = "w-full rounded-full bg-grass-400 py-2.5 text-sm font-bold text-black hover:bg-grass-300";
const ORES: [OfferId, string, string][] = [["mini", "Charbon", "#222226"], ["pack", "Fer", "#d8a27f"], ["plus", "Or", "#ffd23f"], ["sub", "Diamant", "#4de3e0"]];
const REASONS: Record<string, string> = { signup: "Cadeau de bienvenue", pack: "Pack de tokens", sub: "Abonnement", parrainage: "Parrainage", usage: "Demande à l’IA", refund: "Tokens rendus", migration: "Reprise de solde" };
const euro = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
type Row = { delta: number; balance_after: number; reason: string; created_at: string };

function Ore({ color }: { color: string }) {
  return <svg viewBox="0 0 8 8" width="48" height="48" shapeRendering="crispEdges" aria-hidden><path fill="#8b8d91" d="M0 0h8v8H0z" /><path fill="#6f7175" d="M0 3h2v1H0zM5 0h2v1H5zM3 7h3v1H3z" /><path fill={color} d="M1 1h2v2H1zM5 2h2v2H5zM2 5h2v2H2zM6 6h1v1H6z" /></svg>;
}

export function Billing({ tokens }: { tokens?: number }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    supabase.from("token_ledger").select("delta,balance_after,reason,created_at").order("created_at", { ascending: false }).limit(200).then(({ data }) => setRows((data ?? []) as Row[]));
  }, [tokens]);
  // Barre pleine = solde juste après la dernière recharge
  const full = Math.max(tokens ?? 0, rows.find((r) => r.delta > 0 && r.reason !== "refund")?.balance_after ?? 100);
  const since = Date.now() - 30 * 86_400_000;
  const used = rows.filter((r) => (r.reason === "usage" || r.reason === "refund") && Date.parse(r.created_at) > since).reduce((n, r) => n - r.delta, 0);
  return (
    <div className="max-w-6xl space-y-4">
      <section className={box}>
        <p className="text-sm text-zinc-400">Vos tokens</p>
        <p className="mt-1"><span className="display text-6xl">{tokens ?? "…"}</span> restants, soit {Math.floor((tokens ?? 0) / TOKEN_COST)} demandes</p>
        <div role="meter" aria-label="Solde de tokens" aria-valuenow={tokens ?? 0} aria-valuemin={0} aria-valuemax={full} className="mt-4 h-4 border-2 border-white/20 bg-black/40"><div className="h-full bg-grass-400" style={{ width: `${(100 * (tokens ?? 0)) / full}%` }} /></div>
        <p className="mt-2 text-xs text-zinc-500">{used} tokens utilisés sur les 30 derniers jours. {TOKEN_COST} tokens par demande.</p>
      </section>
      {(tokens ?? 100) < 5 * TOKEN_COST && <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">Il vous reste peu de tokens. Rechargez pour continuer à construire.</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ORES.map(([id, name, color]) => { const o = OFFERS[id], hot = id === "pack"; return (
          <article key={id} className={`${box} flex flex-col ${hot ? "!border-grass-400 !bg-grass-400/10" : ""}`}>
            <div className="flex items-center gap-3"><Ore color={color} /><h2 className="font-pixel text-xl">{name}</h2></div>
            <p className="mt-4 text-3xl font-bold">{euro(o.cents / 100)}{id === "sub" && <span className="text-sm font-normal text-zinc-400"> / mois</span>}</p>
            <p className="mt-1 font-semibold">{o.tokens} tokens</p>
            <p className="text-xs text-zinc-500">{euro(o.cents / o.tokens)} les 100 tokens</p>
            <p className="mb-4 mt-3 text-sm text-zinc-400">Environ {o.tokens / TOKEN_COST} demandes.{hot ? " Le plus choisi." : id === "sub" ? " Sans engagement." : ""}</p>
            <button className={`${btn} mt-auto`} onClick={() => startCheckout(id).then(setError)}>{id === "sub" ? "S’abonner" : `Acheter ${o.tokens} tokens`}</button>
          </article>); })}
      </div>
      <p role="status" className="text-sm text-amber-200">{error}</p>
      <section className={box}><h2 className="mb-2 font-semibold">Derniers crédits reçus</h2>
        <ul className="divide-y divide-white/5 text-sm">{rows.filter((r) => r.delta > 0).slice(0, 6).map((r) => <li key={r.created_at} className="flex justify-between py-2"><span>{REASONS[r.reason] ?? r.reason}, {new Date(r.created_at).toLocaleDateString("fr-FR")}</span><span className="text-grass-400">+{r.delta}</span></li>)}</ul>
      </section>
    </div>
  );
}

export function Referral() {
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [stats, setStats] = useState<{ friends: number; paying: number; earned: number } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => { if (session) setLink(`${location.origin}/?ref=${session.user.id.replaceAll("-", "").slice(0, 10)}`); });
    supabase.rpc("referral_stats").then(({ data, error }) => error ? setError("Parrainage indisponible : exécutez supabase/parrainage.sql.") : setStats(data));
  }, []);
  const rate = Math.round(REFERRAL_RATE * 100);
  return (
    <div className="max-w-3xl space-y-4">
      <section className={box}>
        <h2 className="text-2xl font-semibold">Gagnez {rate} % des tokens achetés par vos amis, pendant 12 mois</h2>
        <p className="mt-2 text-sm text-zinc-400">Exemple : un ami achète 500 tokens, vous en recevez {500 * REFERRAL_RATE}.</p>
        <div className="mt-4 flex flex-wrap gap-2"><input readOnly aria-label="Votre lien de parrainage" value={link} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#121613] px-3 py-2 text-sm" />
          <button className="rounded-xl bg-grass-400 px-4 py-2 text-sm font-bold text-black" onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true))}>{copied ? "Lien copié" : "Copier le lien"}</button></div>
        {error && <p className="mt-3 text-sm text-amber-200">{error}</p>}
      </section>
      <div className="grid grid-cols-3 gap-4">{([["Amis inscrits", stats?.friends], ["Amis qui paient", stats?.paying], ["Tokens gagnés", stats?.earned]] as const).map(([label, n]) => <div key={label} className={box}><p className="text-3xl font-semibold">{n ?? "…"}</p><p className="text-xs text-zinc-500">{label}</p></div>)}</div>
    </div>
  );
}

export function Starter({ steps, onPlans, onInvite }: { steps: [string, boolean, () => void][]; onPlans: () => void; onInvite: () => void }) {
  const n = steps.filter((s) => s[1]).length;
  return (
    <div className="mt-2 space-y-2">
      <button onClick={onPlans} className="w-full rounded-xl border border-grass-500/60 bg-grass-400/10 p-3 text-left"><span className="block font-semibold text-white">Recharger des tokens</span><span className="text-xs">Dès {euro(OFFERS.mini.cents / 100)}</span></button>
      {n < steps.length && <div className="rounded-xl border border-white/10 p-3">
        <p className="flex justify-between font-semibold text-white">Bien démarrer<span>{n}/{steps.length}</span></p>
        {steps.map(([label, ok, go]) => <button key={label} onClick={go} className={`flex w-full gap-2 py-1 text-left ${ok ? "text-zinc-600 line-through" : "hover:text-white"}`}><span aria-hidden>{ok ? "✓" : "○"}</span>{label}</button>)}
      </div>}
      <button onClick={onInvite} className="w-full text-left text-xs underline">Inviter un ami et gagner des tokens</button>
    </div>
  );
}
