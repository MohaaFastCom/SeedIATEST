"use client";
import { useEffect, useState } from "react";
import { startCheckout } from "@/lib/checkout";
import { supabase } from "@/lib/supabase";
import { OFFERS, TOKEN_COST, type OfferId } from "@/lib/tokens";

const box = "rounded-2xl border border-white/10 bg-white/[.04] p-5";
const btn = "w-full rounded-xl bg-grass-400 py-2.5 text-sm font-bold text-black shadow-[0_4px_0_#2c6a15] hover:bg-grass-300";
export const ORES: [OfferId, string, string][] = [["mini", "Charbon", "#222"], ["pack", "Fer", "#e0ab8a"], ["plus", "Or", "#ffd83d"], ["sub", "Diamant", "#4ee6e0"]];

export const Ore = ({ c }: { c: string }) => (
  <svg viewBox="0 0 40 44" className="size-12" aria-hidden>
    <path d="M20 0 40 11 20 22 0 11Z" fill="#a5a5a5" /><path d="M0 11 20 22V44L0 33Z" fill="#7d7d7d" /><path d="M40 11 20 22V44L40 33Z" fill="#5f5f5f" />
    {[[17, 7], [9, 10], [25, 12], [4, 20], [11, 31], [26, 25], [32, 30], [31, 18]].map(([x, y]) => <rect key={x + "-" + y} x={x} y={y} width="5" height="4" fill={c} />)}
  </svg>
);

export function Billing({ tokens = 0, subscribed }: { tokens?: number; subscribed?: boolean }) {
  const [msg, setMsg] = useState("");
  const buy = (id: OfferId) => startCheckout(id).then(setMsg);
  return (
    <div className="space-y-6 text-center">
      <section className={box}>
        <p className="text-sm text-zinc-500">{subscribed ? "Abonnement actif" : "Sans abonnement"}</p>
        <p className="display mt-2 text-7xl">{tokens}</p><p>tokens restants, soit {Math.floor(tokens / TOKEN_COST)} demandes</p>
        <div className="mx-auto mt-4 h-2.5 max-w-md overflow-hidden rounded-full bg-zinc-200"><div className="h-full bg-grass-500" style={{ width: `${Math.min(100, tokens / 15)}%` }} /></div>
        {subscribed && <button className="mt-3 text-sm underline" onClick={() => buy("sub")}>Gérer mon abonnement</button>}
      </section>
      <h2 className="text-xl font-semibold">Choisissez votre minerai</h2>
      {msg && <p role="status" className="text-sm text-red-400">{msg}</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {ORES.map(([id, name, color]) => {
          const o = OFFERS[id], tag = id === "pack" ? "Notre conseil" : id === "sub" ? "Meilleur prix" : "";
          return (
            <article key={id} className={`flex flex-col items-center gap-2 overflow-hidden rounded-2xl border bg-[#fff] px-4 pb-5 shadow-sm ${id === "pack" ? "border-2 border-grass-500" : "border-zinc-200"}`}>
              <p className={`-mx-4 h-7 self-stretch py-1 text-xs font-bold ${tag ? "bg-[#dcf2d3]" : ""}`}>{tag}</p>
              <Ore c={color} /><h3 className="font-pixel text-xl">{name}</h3>
              <p className="display text-4xl">{(o.cents / 100).toFixed(2).replace(".", ",")} €</p>
              <ul className="mb-3 space-y-1 text-sm text-zinc-500">
                <li><b>{o.tokens} tokens</b>{id === "sub" && " par mois"}</li><li>{o.tokens / TOKEN_COST} demandes à l’IA</li>
                <li>{(o.cents / o.tokens).toFixed(2).replace(".", ",")} € les 100 tokens</li><li>{id === "sub" ? "Annulable à tout moment" : "Paiement unique"}</li>
              </ul>
              <button className={`${btn} mt-auto`} onClick={() => buy(id)}>{id === "sub" ? "S’abonner" : "Acheter"}</button>
            </article>
          );
        })}
      </div>
      <p className="text-xs text-zinc-500">Paiement sécurisé par Stripe. Une demande coûte {TOKEN_COST} tokens, l’Undo est gratuit.</p>
    </div>
  );
}

export function Referral() {
  const [s, setS] = useState<{ code: string; signups: number; paying: number; earned: number } | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => { supabase.rpc("seed_referral_stats").then(({ data, error }) => data?.code ? setS(data) : setStatus(`Parrainage pas encore activé : exécutez supabase/parrainage.sql. ${error?.message ?? ""}`)); }, []);
  const link = s ? `${location.origin}/?ref=${s.code}` : "…";
  const copy = () => navigator.clipboard.writeText(link).then(() => { setStatus("Lien copié ✓"); localStorage.setItem("seedai-shared", "1"); });
  return (
    <div className="space-y-6 text-center">
      <div><p className="display text-8xl text-grass-500">10 %</p><h2 className="text-2xl font-semibold">des tokens achetés par vos amis, pendant 12 mois</h2></div>
      <div className="mx-auto flex max-w-xl gap-2">
        <input readOnly aria-label="Lien de parrainage" value={link} className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-[#fff] px-3" />
        <button className={`${btn} !w-auto px-5`} disabled={!s} onClick={copy}>Copier le lien</button>
      </div>
      <p role="status" className="min-h-5 text-sm text-zinc-500">{status}</p>
      <div className="grid grid-cols-3 gap-3">
        {[["Amis inscrits", s?.signups], ["Amis qui paient", s?.paying], ["Tokens gagnés", s?.earned]].map(([l, v]) => <div key={l} className={box}><p className="display text-4xl">{v ?? "…"}</p><p className="text-xs text-zinc-500">{l}</p></div>)}
      </div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {[["Partagez", "Envoyez votre lien personnel."], ["Votre ami s’inscrit", "Avec ce lien, sur son navigateur."], ["Vous gagnez", "500 tokens achetés = 50 pour vous."]].map(([t, x], i) => <li key={t} className={box}><b className="font-pixel text-grass-400">{i + 1}</b><p className="font-semibold">{t}</p><p className="text-sm text-zinc-500">{x}</p></li>)}
      </ol>
      <p className="text-xs text-zinc-500">Si vous publiez votre lien dans une vidéo ou un post, indiquez « Publicité ».</p>
    </div>
  );
}
