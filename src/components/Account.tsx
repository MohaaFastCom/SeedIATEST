"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export function Account() {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const ref = new URLSearchParams(location.search).get("ref");
    if (ref) localStorage.setItem("seedai-ref", ref);
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return setLabel("");
      const { data: p } = await supabase.from("profiles").select().single();
      if (!p) return;
      const code = localStorage.getItem("seedai-ref");
      if (code) supabase.rpc("claim_referral", { p_code: code }).then(({ error }) => { if (!error) localStorage.removeItem("seedai-ref"); });
      if (!p.welcomed) fetch("/api/welcome", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } });
      setLabel(`${p.tokens ?? 0} tokens`);
    }
    const { data } = supabase.auth.onAuthStateChange(() => void setTimeout(load, 0));
    addEventListener("credits", load);
    return () => { data.subscription.unsubscribe(); removeEventListener("credits", load); };
  }, []);
  return (
    <a href="/connexion" aria-label={label ? `Mon compte, ${label}` : "Se connecter"} title={label ? "Mon compte" : "Se connecter"} className="flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap block-btn px-3 text-xs">
      <svg className="text-grass-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
      {label && <span className="max-md:hidden">{label}</span>}
    </a>
  );
}
