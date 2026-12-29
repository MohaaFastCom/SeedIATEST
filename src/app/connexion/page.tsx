"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import cube from "@/assets/cube.webp";
import { HeroBackground } from "@/components/HeroBackground";
import { supabase } from "@/lib/supabase";

const SLIDES = [
  ["Votre serveur,", "en une phrase", "Décrivez votre idée, SeedAI prépare le zip.", ["Survie", "8 joueurs"], ["Créatif", "5 amis"], ["Chill", "10 joueurs"]],
  ["Vos plugins,", "déjà rangés", "Les .jar compatibles arrivent dans plugins/ (PaperMC).", ["LuckPerms", "Grades"], ["EssentialsX", "Commandes"], ["WorldEdit", "Construction"]],
  ["Vos grades,", "déjà créés", "Des préfixes colorés, prêts dès le premier démarrage.", ["Joueur", "Base"], ["VIP", "Bonus"], ["Admin", "Gestion"]],
  ["Déposez le zip,", "et jouez", "Chez l’hébergeur de votre choix.", ["1. Envoyez", "à la racine"], ["2. Décompressez", "tout"], ["3. Démarrez", "le serveur"]],
] as const;
const field = "w-full rounded-xl bg-[#eef6ea] px-4 py-3 outline-none focus:ring-2 focus:ring-grass-500";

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
    const reset = new URLSearchParams(location.search).has("reset");
    if (reset) setMode("reset");
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user.email ?? "");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const done = (error: { message: string } | null, ok = "") => setMessage(error ? error.message : ok);

  // retour au site, qui relance la génération en attente
  const enter = () => router.push(localStorage.getItem("seedai-pending") ? "/#creer" : "/");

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
      <div className="relative flex min-h-[calc(100svh-1.5rem)] flex-col overflow-hidden rounded-3xl bg-[#050a06] p-3">
        <HeroBackground />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[#050a06]/45" />
        <header className="relative mx-auto flex w-full max-w-5xl items-center justify-between rounded-full border border-white/10 bg-[#0b120c]/95 py-2 pl-5 pr-2 text-white">
          <a href="/" className="flex items-center gap-2 font-pixel text-2xl"><img src={cube.src} alt="" className="size-9" /><span>Seed<span className="text-grass-400">AI</span></span></a>
          <a href="/" className="rounded-full border border-white/15 bg-black px-4 py-2.5 text-sm font-semibold text-white hover:border-grass-400">← Retour au site</a>
        </header>

        <main className="relative mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 py-10 lg:grid-cols-[1fr_24rem]">
          <section className="hidden text-white lg:block">
            <div className="min-h-[22rem]">
              <h1 className="font-pixel text-5xl leading-tight [text-shadow:0_3px_0_#000]">{head}<br /><span className="cadre bg-grass-800">{mark}</span></h1>
              <p className="mt-4 max-w-sm text-lg [text-shadow:0_2px_8px_#000]">{sub}</p>
              <ul className="mt-12 grid grid-cols-3 gap-4">
                {cards.map(([name, detail]) => (
                  <li key={name} className="flotte rounded-2xl border border-white/15 bg-[#0b120c]/80 p-4 text-center backdrop-blur">
                    <img src={cube.src} alt="" className="mx-auto size-12" />
                    <p className="mt-3 font-pixel">{name}</p>
                    <p className="text-xs text-zinc-400">{detail}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 flex gap-2">
              {SLIDES.map((s, i) => (
                <button key={s[1]} type="button" aria-label={`Aperçu ${i + 1}`} onClick={() => setSlide(i)} className="h-4 w-20">
                  <span className="block h-0.5 bg-white/25">{i === slide && <span onAnimationEnd={() => setSlide((i + 1) % SLIDES.length)} className="barre block h-full bg-white" />}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="mx-auto w-full max-w-sm rounded-3xl bg-white p-6 text-zinc-900 shadow-2xl shadow-black/60">
            <p className="inline-block rounded-full bg-[#eef6ea] px-3 py-1 text-xs text-zinc-600">Pour continuer vers votre espace SeedAI</p>
            <h2 className="mt-4 font-pixel text-3xl">{connected ? "Vous êtes" : mode === "signup" ? "Créez votre" : mode === "reset" ? "Nouveau" : "Content de vous"} <span className="cadre cadre-plein text-white">{connected ? "connecté" : mode === "signup" ? "compte" : mode === "reset" ? "mot de passe" : "revoir"}</span></h2>
            {connected ? (
              <>
                <p className="mt-4 break-all text-sm text-zinc-600">{user}</p>
                <a href="/dashboard" className="mt-4 block w-full rounded-full bg-grass-400 py-3 text-center font-pixel text-black">Dashboard</a>
                <button type="button" onClick={() => supabase.auth.signOut()} className="mt-4 w-full rounded-full border border-zinc-300 py-3 font-pixel">Se déconnecter</button>
              </>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-3">
                {mode !== "reset" && (
                  <>
                    <div className="grid grid-cols-2 rounded-full bg-zinc-100 p-1 text-sm">
                      {(["login", "signup"] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setMessage(""); }} className={`rounded-full py-2 font-pixel ${mode === m ? "bg-zinc-900 text-white" : "text-zinc-500"}`}>{m === "login" ? "Connexion" : "Créer un compte"}</button>)}
                    </div>
                    <button type="button" onClick={async () => done((await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin } })).error)} className="w-full rounded-full border border-zinc-300 py-3 text-sm font-semibold"><b className="mr-2">G</b>Continuer avec Google</button>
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
                <button className="w-full rounded-full bg-grass-800 p-1 text-white shadow-lg shadow-grass-800/40">
                  <span className="block rounded-full border border-dashed border-white/60 py-2.5 font-pixel uppercase">{mode === "signup" ? "Créer mon compte" : mode === "reset" ? "Enregistrer" : "Se connecter"} ↗</span>
                </button>
                {mode !== "reset" && <button type="button" onClick={magic} className="w-full text-xs text-zinc-500 underline">Recevoir un lien magique</button>}
              </form>
            )}
            <p role="status" className="mt-3 text-sm text-grass-800">{message}</p>
          </section>
        </main>

        <footer className="relative mx-auto flex w-full max-w-5xl flex-wrap justify-between gap-2 rounded-full bg-[#0b120c]/85 px-5 py-3 text-xs text-zinc-300">
          <span>Un seul compte pour tout SeedAI</span>
          <span className="flex gap-3"><a href="/cgv">CGV</a><a href="/confidentialite">Confidentialité</a><a href="/mentions-legales">Mentions légales</a></span>
        </footer>
      </div>
    </div>
  );
}
