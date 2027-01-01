"use client";
import { useEffect, useState } from "react";
import { startCheckout } from "@/lib/checkout";
import { supabase } from "@/lib/supabase";
import { OFFERS, TOKEN_COST, type OfferId } from "@/lib/tokens";

export const ORES: [OfferId, string, string][] = [["mini", "Charbon", "charbon"], ["pack", "Fer", "fer"], ["plus", "Or", "or"], ["sub", "Diamant", "diamant"]];
export const Ore = ({ c }: { c: string }) => <img src={`/ores/${c}.png`} alt="" className="levite h-14 w-auto self-start" />;

const INFO: Record<OfferId, string> = { mini: "Pour tester de nouvelles idées.", pack: "Pour construire votre serveur.", plus: "Pour les gros projets et les mini-jeux.", sub: "Pour les créateurs et les événements." };
const eur = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

export function Billing({ tokens = 0, subscribed }: { tokens?: number; subscribed?: boolean }) {
  const [msg, setMsg] = useState("");
  const [perAsk, setPerAsk] = useState(false);
  return (
    <div className="pt">
      <p className="pt-eyebrow">Tarifs</p>
      <h2>Commencez petit. Construisez grand avec le bon minerai.</h2>
      <p className="pt-sub">Des packs dès 4,90 €, ou 1 500 tokens chaque mois. Une demande à l’IA coûte {TOKEN_COST} tokens.</p>
      <div className="pt-toggle" role="group" aria-label="Affichage du prix">
        <i className={perAsk ? "on" : ""} />
        {["Prix du pack", "Par demande"].map((l, i) => <button key={l} aria-pressed={perAsk === !!i} onClick={() => setPerAsk(!!i)}>{l}</button>)}
      </div>
      <p className="mt-2 text-xs text-zinc-500">Jusqu’à <b>23 %</b> moins cher par demande avec Diamant</p>
      {msg && <p role="status" className="mt-2 text-sm text-red-400">{msg}</p>}
      <div className="pt-box">
        <div className="pt-grid">
          {ORES.map(([id, name, img]) => {
            const o = OFFERS[id], sub = id === "sub", asks = o.tokens / TOKEN_COST;
            return (
              <article key={id} className={`pt-col ${id === "pack" ? "hot" : ""}`}>
                <p className="pt-chip">{sub ? "Abonnement" : "Pack unique"}</p>
                <Ore c={img} />
                <p className="pt-name">{name}{id === "pack" && <span className="pt-badge">Populaire</span>}</p>
                <p className="pt-desc">{INFO[id]}</p>
                <p className="pt-price">{eur(perAsk ? o.cents / asks : o.cents)} €<small>{perAsk ? "/demande" : sub ? "/mois" : ""}</small></p>
                <button className="pt-cta" onClick={() => startCheckout(id).then(setMsg)}>{sub ? (subscribed ? "Gérer l’abonnement" : "S’abonner") : `Acheter ${o.tokens} tokens`}</button>
                <ul className="pt-list">{[`${o.tokens} tokens${sub ? " par mois" : ""}`, `${asks} demandes à l’IA`, sub ? "Annulable à tout moment" : "Sans abonnement", "Tokens conservés", "Refus de l’IA : tokens rendus", "Undo gratuit"].map((f) => <li key={f}>{f}</li>)}</ul>
              </article>
            );
          })}
        </div>
        <div className="pt-band">
          <div><b>Votre solde</b><p className="text-sm text-zinc-500">{tokens} tokens, soit {Math.floor(tokens / TOKEN_COST)} demandes</p>
            {["Paiement Stripe", "Sans engagement", "Undo gratuit"].map((t) => <span key={t} className="pt-tag">{t}</span>)}</div>
          <div className="h-3 w-full max-w-64 overflow-hidden rounded-full bg-zinc-200"><div className="h-full bg-grass-500" style={{ width: `${Math.min(100, tokens / 15)}%` }} /></div>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  ["charbon", "Partagez", "Envoyez votre lien personnel.", ["Lien unique à votre compte", "Discord, YouTube ou message"]],
  ["fer", "Votre ami s’inscrit", "Avec votre lien, sur son navigateur.", ["Compte de moins de 7 jours", "Rattaché à vous automatiquement"]],
  ["diamant", "Vous gagnez", "À chacun de ses achats.", ["10 % de ses tokens", "Pendant 12 mois"]],
] as const;

export function Referral() {
  const [s, setS] = useState<{ code: string; signups: number; paying: number; earned: number } | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => { supabase.rpc("seed_referral_stats").then(({ data, error }) => data?.code ? setS(data) : setStatus(`Parrainage indisponible. ${error?.message ?? ""}`)); }, []);
  const link = s ? `${location.origin}/?ref=${s.code}` : "…";
  const copy = () => navigator.clipboard.writeText(link).then(() => { setStatus("Lien copié ✓"); localStorage.setItem("seedai-shared", "1"); });
  return (
    <div className="pt">
      <p className="pt-eyebrow">Parrainage</p>
      <h2>Invitez vos amis, minez des tokens.</h2>
      <p className="pt-sub">Vous recevez 10 % des tokens que vos amis achètent, pendant 12 mois.</p>
      <div className="pt-box">
        <div className="pt-grid">
          {STEPS.map(([img, title, text, list], i) => (
            <article key={title} className={`pt-col ${i === 2 ? "hot" : ""}`}>
              <p className="pt-chip">Étape {i + 1}</p><Ore c={img} />
              <p className="pt-name">{title}{i === 2 && <span className="pt-badge">10 %</span>}</p>
              <p className="pt-desc">{text}</p>
              <ul className="pt-list">{list.map((f) => <li key={f}>{f}</li>)}</ul>
            </article>
          ))}
        </div>
        <div className="pt-band">
          <div className="min-w-0 flex-1"><b>Votre lien</b><p className="truncate text-sm text-zinc-500">{link}</p></div>
          <button className="pt-cta vert !w-auto !px-6" disabled={!s} onClick={copy}>Copier le lien</button>
        </div>
        <div className="pt-grid border-t border-zinc-200">
          {([["Amis inscrits", s?.signups], ["Amis qui paient", s?.paying], ["Tokens gagnés", s?.earned]] as const).map(([l, v]) => <div key={l} className="pt-col"><p className="pt-chip">{l}</p><p className="pt-price">{v ?? "…"}</p></div>)}
        </div>
      </div>
      <p role="status" className="mt-3 text-sm text-zinc-500">{status}</p>
      <p className="mt-2 text-xs text-zinc-500">Si vous publiez votre lien dans une vidéo ou un post, indiquez « Publicité ».</p>
    </div>
  );
}
