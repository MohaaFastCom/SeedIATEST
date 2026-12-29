"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

const field = "w-full rounded-xl border border-white/10 bg-[#050806] px-4 py-3 outline-none focus:border-[#22c55e]";

export function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [signup, setSignup] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [marketing, setMarketing] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { if (open) ref.current?.showModal(); else ref.current?.close(); }, [open]);

  async function submit(e: FormEvent | null) {
    e?.preventDefault();
    setMessage("Un instant…");
    const options = { emailRedirectTo: location.origin, data: { marketing } };
    const { data, error } = !e
      ? await supabase.auth.signInWithOtp({ email, options })
      : signup
        ? await supabase.auth.signUp({ email, password, options })
        : await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? error.message : data.session ? "" : "Vérifiez votre boîte mail et cliquez sur le lien. Votre idée est conservée.");
  }

  return (
    <dialog ref={ref} onClose={onClose} aria-label="Connexion à SeedAI" className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl border border-[#22c55e]/30 bg-[#0a0f0c] p-6 text-[#e8efe6] shadow-[0_0_60px_-10px_rgb(34_197_94/0.5)] backdrop:bg-[#050806]/80 backdrop:bg-[radial-gradient(rgb(34_197_94/0.35)_1.5px,transparent_1.5px)] backdrop:bg-[size:12px_12px]">
      <button type="button" onClick={onClose} aria-label="Fermer" className="float-right text-zinc-400">✕</button>
      <h2 className="font-pixel text-3xl">{signup ? "Créez votre" : "Content de vous"} <span className="cadre bg-grass-800">{signup ? "compte" : "revoir"}</span></h2>
      <p className="mt-2 text-sm text-zinc-400">Connectez-vous pour générer votre serveur.</p>
      <div className="mt-4 grid grid-cols-2 rounded-full bg-[#050806] p-1 text-sm">
        {[false, true].map((v) => <button key={String(v)} type="button" aria-pressed={signup === v} onClick={() => { setSignup(v); setMessage(""); }} className={`rounded-full py-2 ${signup === v ? "bg-[#22c55e] font-semibold text-black" : "text-zinc-400"}`}>{v ? "Créer un compte" : "Connexion"}</button>)}
      </div>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <input type="email" required aria-label="Email" placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        <input type="password" required minLength={8} aria-label="Mot de passe" placeholder="Mot de passe (8 caractères min.)" autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        <label className="flex gap-2 text-xs text-zinc-400"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="accent-[#22c55e]" />J’accepte de recevoir les actualités et relances de SeedAI par email (facultatif).</label>
        <button className="w-full rounded-full bg-[#22c55e] py-3 font-semibold text-black">{signup ? "Créer mon compte" : "Me connecter"}</button>
        <button type="button" onClick={(e) => e.currentTarget.form!.querySelector("input")!.reportValidity() && submit(null)} className="w-full rounded-full border border-white/15 py-3 text-sm">Recevoir un lien magique</button>
      </form>
      <p role="status" className="mt-3 text-sm text-[#4ade80]">{message}</p>
    </dialog>
  );
}
