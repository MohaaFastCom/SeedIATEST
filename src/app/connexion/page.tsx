"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import cube from "@/assets/cube.webp";
import bloc from "@/assets/bloc.webp";
import { supabase } from "@/lib/supabase";

const SLIDES = [
  ["Votre serveur,", "en direct", "Décrivez un changement, SeedAI l’applique en jeu.", ["Arène", "en pierre"], ["Règles", "gamerules"], ["Grades", "LuckPerms"]],
  ["Un seul fichier,", "c’est tout", "SeedBridge.jar est gratuit.", ["1. Glissez", "dans plugins/"], ["2. Démarrez", "le serveur"], ["3. Tapez", "/seed pair"]],
  ["Une erreur ?", "Undo", "La dernière opération s’annule en un clic.", ["Blocs", "restaurés"], ["Règles", "rétablies"], ["Grades", "annulés"]],
  ["100 tokens", "offerts", "À la création de votre compte.", ["Gratuit", "100 tokens"], ["Pack", "500 tokens"], ["Mensuel", "1 500 / mois"]],
] as const;
const field = "w-full rounded-xl bg-[#eef4fa] px-4 py-3 outline-none focus:ring-2 focus:ring-sky-500";

export default function Connexion() {
  const router = useRouter();
  const [slide, setSlide] = useState(0);
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [message, setMessage] = useState("");
  const [user, setUser] = useState("");

  useEffect(() => {
    if (new URLSearchParams(location.search).has("inscription")) setMode("signup");
    const reset = new URLSearchParams(location.search).has("reset");
    if (reset) setMode("reset");
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user.email ?? "");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const done = (error: { message: string } | null, ok = "") => setMessage(error ? error.message : ok);

  // une phrase en attente ouvre directement le dashboard
  const enter = () => router.push(localStorage.getItem("seedai-prompt") ? "/dashboard" : "/");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMessage("Un instant…");
    if (mode === "reset") return done((await supabase.auth.updateUser({ password })).error, "Mot de passe modifié.");
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? done(error) : enter();
    }
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin, data: { marketing } } });
    if (data.session) return enter();
    done(error, "Vérifiez votre boîte mail pour activer votre compte.");
  }
  async function forgot() {
    if (!email) return setMessage("Saisissez d’abord votre email.");
    done((await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/connexion?reset=1` })).error, "Lien envoyé par email.");
  }
  async function magic() {
    if (!email) return setMessage("Saisissez d’abord votre email.");
    done((await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin, data: { marketing } } })).error, "Lien de connexion envoyé par email.");
  }

  const [head, mark, sub, ...cards] = SLIDES[slide];
  const connected = user && mode !== "reset";
  return (
    <div className="bg-white p-2 sm:p-3">
      <div className="relative flex min-h-[calc(100svh-1.5rem)] flex-col sky overflow-hidden rounded-3xl p-3">
        <i aria-hidden className="cloud left-[6%] top-40" /><i aria-hidden className="cloud right-[10%] top-56" style={{ animationDelay: "-20s" }} />
        <div aria-hidden className="floor" />
        <header className="relative mx-auto flex w-full max-w-5xl items-center justify-between rounded-[22px] border border-white/15 bg-[#22252d]/75 py-2 pl-4 pr-2 text-white shadow-xl backdrop-blur-md">
          <a href="/" className="flex items-center gap-2 font-pixel text-2xl"><img src={cube.src} alt="" className="size-9" /><span>Seed<span className="text-grass-400">AI</span></span></a>
          <a href="/" className="block-btn block-btn-clair px-4 py-2.5 text-sm">← Retour au site</a>
        </header>

        <main className="relative mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 py-10 lg:grid-cols-[1fr_24rem]">
          <section className="hidden text-white lg:block">
            <div className="min-h-[22rem]">
              <h1 className="display text-7xl text-white [text-shadow:0_4px_0_rgb(10_50_110/.35)]">{head}<br />{mark}</h1>
              <p className="mt-4 max-w-sm text-lg font-semibold text-white [text-shadow:0_2px_6px_rgb(8_37_74/.6)]">{sub}</p>
              <ul className="mt-12 grid grid-cols-3 gap-4">
                {cards.map(([name, detail]) => (
                  <li key={name} className="flotte rounded-2xl bg-white p-4 text-center text-zinc-900 shadow-xl shadow-sky-900/20">
                    <img src={bloc.src} alt="" className="mx-auto size-12" />
                    <p className="display mt-3 text-2xl">{name}</p>
                    <p className="text-xs text-zinc-500">{detail}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 flex gap-2">
              {SLIDES.map((s, i) => (
                <button key={s[1]} type="button" aria-label={`Aperçu ${i + 1}`} onClick={() => setSlide(i)} className="h-4 w-20">
                  <span className="block h-0.5 bg-[#08254a]/20">{i === slide && <span onAnimationEnd={() => setSlide((i + 1) % SLIDES.length)} className="barre block h-full bg-[#08254a]" />}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="mx-auto w-full max-w-sm rounded-3xl bg-white p-6 text-zinc-900 shadow-2xl shadow-sky-900/30">
            <p className="inline-block rounded-full bg-[#eef4fa] px-3 py-1 text-xs text-zinc-600">Pour continuer vers votre espace SeedAI</p>
            <h2 className="display mt-4 text-5xl">{connected ? "Vous êtes" : mode === "signup" ? "Créez votre" : mode === "reset" ? "Nouveau" : "Content de vous"} <span className="text-sky-600">{connected ? "connecté" : mode === "signup" ? "compte" : mode === "reset" ? "mot de passe" : "revoir"}</span></h2>
            {connected ? (
              <>
                <p className="mt-4 break-all text-sm text-zinc-600">{user}</p>
                <a href="/dashboard" className="block-btn mt-4 block w-full py-3 text-center">Dashboard</a>
                <button type="button" onClick={() => supabase.auth.signOut()} className="mt-4 w-full rounded-xl border border-zinc-200 py-3 font-semibold hover:bg-zinc-50">Se déconnecter</button>
              </>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-3">
                {mode !== "reset" && (
                  <>
                    <div className="grid grid-cols-2 rounded-xl bg-zinc-100 p-1 text-sm">
                      {(["login", "signup"] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setMessage(""); }} className={`rounded-lg py-2 font-semibold ${mode === m ? "bg-zinc-900 text-white" : "text-zinc-500"}`}>{m === "login" ? "Connexion" : "Créer un compte"}</button>)}
                    </div>
                    <button type="button" onClick={async () => done((await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin } })).error)} className="w-full rounded-xl border border-zinc-200 py-3 text-sm font-semibold hover:bg-zinc-50"><b className="mr-2">G</b>Continuer avec Google</button>
                    <p className="text-center text-xs text-zinc-400">ou par email</p>
                    <label className="block text-xs font-bold">Email
                      <input type="email" required autoComplete="email" placeholder="vous@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} className={`${field} mt-1 text-sm font-normal`} />
                    </label>
                  </>
                )}
                <div className="flex justify-between text-xs font-bold">
                  <label htmlFor="mdp">Mot de passe</label>
                  {mode === "login" && <button type="button" onClick={forgot} className="text-grass-800">Oublié ?</button>}
                </div>
                <div className="relative">
                  <input id="mdp" type={show ? "text" : "password"} required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={`${field} pr-20 text-sm`} />
                  <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-3 text-xs text-zinc-500">{show ? "Masquer" : "Afficher"}</button>
                </div>
                {mode === "signup" && <label className="flex gap-2 text-xs text-zinc-500"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />J’accepte de recevoir les actualités et relances par email (facultatif).</label>}
                <button className="block-btn w-full py-3">{mode === "signup" ? "Créer mon compte" : mode === "reset" ? "Enregistrer" : "Se connecter"}</button>
                {mode !== "reset" && <button type="button" onClick={magic} className="w-full text-xs text-zinc-500 underline">Recevoir un lien magique</button>}
              </form>
            )}
            <p role="status" className="mt-3 text-sm text-grass-800">{message}</p>
          </section>
        </main>

        <footer className="relative mx-auto flex w-full max-w-5xl flex-wrap justify-between gap-2 rounded-[22px] bg-[#22252d]/85 px-5 py-3 text-xs text-zinc-300">
          <span>Un seul compte pour tout SeedAI</span>
          <span className="flex gap-3"><a href="/cgv">CGV</a><a href="/confidentialite">Confidentialité</a><a href="/mentions-legales">Mentions légales</a></span>
        </footer>
      </div>
    </div>
  );
}
