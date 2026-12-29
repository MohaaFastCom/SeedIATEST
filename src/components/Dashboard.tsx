"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { downloadZip } from "@/lib/zip";
import type { SeedPack } from "@/lib/types";

type Server = { id: string; pack: SeedPack; edits: number };
const TABS = ["Vue d’ensemble", "Fichiers", "Paramètres"];
const card = "rounded-2xl border border-white/10 bg-[#0b120c] p-4";
const field = "w-full rounded-lg border border-white/15 bg-black px-3 py-2";
const btn = "rounded-full bg-grass-400 px-5 py-2 font-pixel text-black disabled:opacity-50";
const item = (on: boolean) => `block w-full truncate rounded-lg px-3 py-2 text-left text-sm ${on ? "bg-grass-500/15 text-grass-300" : "text-zinc-300 hover:bg-white/5"}`;

export function Dashboard() {
  const [servers, setServers] = useState<Server[] | null>(null);
  const [logged, setLogged] = useState(false);
  const [id, setId] = useState("");
  const [tab, setTab] = useState(0);
  const [path, setPath] = useState("server.properties");
  const [changed, setChanged] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return setServers([]);
      setLogged(true);
      const { data, error } = await supabase.from("servers").select("id,pack,edits").order("created_at", { ascending: false });
      if (error) setNote(`Impossible de charger vos serveurs (${error.code} : ${error.message})`);
      const list = (data ?? []) as Server[];
      let local: (SeedPack & { id?: string }) | null = null;
      try { local = JSON.parse(sessionStorage.getItem("seedai-pack") ?? "null"); } catch {}
      if (local && (error || !local.id)) list.unshift({ id: "local", pack: local, edits: 0 });
      setServers(list);
      setId(list.find((x) => x.id === local?.id)?.id ?? list[0]?.id ?? "");
    })();
  }, []);

  const server = servers?.find((s) => s.id === id);
  const pack = server?.pack;
  const file = pack?.files.find((f) => f.path === path) ?? pack?.files[0];

  async function edit() {
    setBusy(true); setNote("Gemini modifie votre serveur…");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/edit", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ id, message }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setServers((list) => list!.map((s) => s.id === id ? { ...s, pack: data.pack, edits: s.edits + 1 } : s));
      setChanged(data.changed); setNote(`${data.reply} Retéléchargez le zip et réinstallez-le.`); setMessage("");
      if (data.changed[0]) { setPath(data.changed[0]); setTab(1); }
    } catch (e) { setNote((e as Error).message); }
    setBusy(false);
  }

  async function account(change: { email?: string; password?: string }) {
    const { error } = await supabase.auth.updateUser(change);
    setNote(error ? error.message : change.email ? "Confirmez le changement depuis l’email reçu." : "Mot de passe modifié.");
  }

  async function download() {
    setBusy(true);
    try {
      const missing = await downloadZip(pack!, setNote);
      setNote(missing.length ? `Zip créé. À ajouter à la main : ${missing.join(", ")}.` : "Zip créé.");
    } catch { setNote("Le zip n’a pas pu être créé."); }
    setBusy(false);
  }

  if (!servers) return <p className="p-10 text-center">Chargement…</p>;

  return (
    <div className="mx-auto grid min-h-screen max-w-7xl items-start gap-4 px-3 py-6 lg:grid-cols-[15rem_1fr]">
      <aside className={`${card} space-y-5`}>
        <p className="font-pixel text-2xl text-grass-400">Dashboard</p>
        <nav className="space-y-1">{TABS.map((t, i) => <button key={t} onClick={() => setTab(i)} className={item(tab === i)}>{t}</button>)}</nav>
        <div>
          <h2 className="mb-2 font-pixel">Mes serveurs</h2>
          <div className="max-h-72 space-y-1 overflow-auto">{servers.map((s) => <button key={s.id} disabled={busy} onClick={() => { setId(s.id); setChanged([]); setNote(""); }} className={item(s.id === id)}>{s.pack.projectName}</button>)}</div>
          <a href="/#creer" className="mt-3 block text-sm text-grass-400">+ Nouveau serveur</a>
        </div>
      </aside>

      <div className="min-w-0 space-y-4">
        {pack && <header className={`${card} flex flex-wrap items-center gap-3`}>
          <div className="mr-auto"><h1 className="font-pixel text-2xl">{pack.projectName}</h1><p className="text-sm text-zinc-400">{pack.platform} {pack.minecraftVersion}</p></div>
          <button onClick={download} disabled={busy} className={btn}>Télécharger .zip</button>
        </header>}
        {note && <p role="status" className="text-sm text-amber-300">{note}</p>}

        {tab === 2 ? <section className={`${card} max-w-md space-y-3`}>
          <h2 className="font-pixel text-xl">Mon compte</h2>
          <input className={field} type="email" aria-label="Nouvel email" placeholder="Nouvel email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className={btn} disabled={!email.includes("@")} onClick={() => account({ email })}>Changer l’email</button>
          <input className={field} type="password" aria-label="Nouveau mot de passe" placeholder="Nouveau mot de passe (8 caractères min.)" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className={btn} disabled={password.length < 8} onClick={() => account({ password })}>Changer le mot de passe</button>
          <button className="block text-sm text-zinc-400 underline" onClick={async () => { await supabase.auth.signOut(); sessionStorage.removeItem("seedai-pack"); location.href = "/connexion"; }}>Se déconnecter</button>
        </section>
        : !pack ? <p className={card}>{logged ? <>Aucun serveur pour l’instant. <a href="/#creer" className="underline">Créez-en un</a>.</> : <><a href="/connexion" className="underline">Connectez-vous</a> pour voir vos serveurs.</>}</p>
        : tab === 0 ? <>
          <div className="grid gap-3 sm:grid-cols-3">{[["Plugins", pack.plugins.length], ["Fichiers", pack.files.length], ["Modifications IA", `${server!.edits}/20`]].map(([label, value]) => <div key={label} className={card}><p className="text-sm text-zinc-400">{label}</p><p className="font-pixel text-3xl text-grass-400">{value}</p></div>)}</div>
          <section className={card}><h2 className="mb-2 font-pixel text-xl">Plugins</h2><ul className="divide-y divide-white/10 text-sm">{pack.plugins.map((p) => <li key={p.name} className="py-2"><a href={p.officialUrl} target="_blank" rel="noreferrer" className="underline">{p.name}</a> <span className="text-zinc-400">{p.purpose}</span></li>)}</ul>
            {pack.autoPlugins.length > 0 && <p className="mt-2 text-sm text-zinc-500">Inclus dans le zip : {pack.autoPlugins.join(", ")}</p>}</section>
          <section className={card}><h2 className="mb-2 font-pixel text-xl">À vérifier</h2><ul className="list-disc pl-5 text-sm">{pack.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></section>
        </> : <section className={`${card} grid gap-3 md:grid-cols-[14rem_1fr]`}>
          <div className="max-h-[28rem] overflow-auto">{pack.files.map((f) => <button key={f.path} title={f.path} onClick={() => setPath(f.path)} className={item(f === file)}>{changed.includes(f.path) && <span className="text-amber-300">● </span>}{f.path}</button>)}</div>
          <pre className="h-[28rem] min-w-0 overflow-auto whitespace-pre-wrap rounded-xl bg-black p-4 text-xs leading-6">{file?.content}</pre>
        </section>}

        {id === "local" && <p className="text-sm text-zinc-400">Ce serveur n’est pas enregistré : la modification par IA est indisponible.</p>}

        {pack && id !== "local" && tab < 2 && <div className="sticky bottom-3 flex gap-2 rounded-2xl border border-grass-500/40 bg-black p-2 shadow-[0_0_30px_-10px_#8ee53f]">
          <input className="min-w-0 flex-1 bg-transparent px-3" aria-label="Demande à l’IA" placeholder="Demandez une modification : « passe en difficile, 50 joueurs »" value={message} maxLength={1000} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !busy && message.trim().length > 2 && edit()} />
          <button className={btn} disabled={busy || message.trim().length < 3} onClick={edit}>Modifier</button>
        </div>}
      </div>
    </div>
  );
}
