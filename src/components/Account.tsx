"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export function Account() {
  const [label, setLabel] = useState("");
  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return setLabel("");
      const { data: p } = await supabase.from("profiles").select().single();
      if (!p) return;
      if (!p.welcomed) fetch("/api/welcome", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } });
      const pro = p.pro_until && new Date(p.pro_until) > new Date();
      setLabel([p.free && `${p.free} gratuit`, p.pack && `${p.pack} Pack`, pro && `${20 - p.pro_used}/20 Pro`].filter(Boolean).join(" · ") || "0 crédit");
    }
    const { data } = supabase.auth.onAuthStateChange(() => void setTimeout(load, 0));
    addEventListener("credits", load);
    return () => { data.subscription.unsubscribe(); removeEventListener("credits", load); };
  }, []);
  if (!label) return null;
  return <button type="button" title="Crédits serveur restants. Cliquer pour se déconnecter." onClick={() => supabase.auth.signOut()} className="whitespace-nowrap rounded-full border border-[#22c55e]/40 px-3 py-1 text-xs text-[#4ade80]">{label}</button>;
}
