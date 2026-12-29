"use client";
import { startCheckout } from "@/lib/checkout";
import { useEffect, useState, type FormEvent } from "react";
import bloc from "@/assets/bloc.webp";
import { supabase } from "@/lib/supabase";
import { downloadZip } from "@/lib/zip";
import type { SeedPack } from "@/lib/types";
import { line } from "./MotdPreview";
import { LiveApply } from "./LiveApply";

type Server = { id: string; pack: SeedPack; edits: number };
const NAV = [["Accueil", "M3 11l9-8 9 8v10H3z"], ["Mes serveurs", "M4 4h16v6H4zM4 14h16v6H4z"], ["Fichiers", "M6 3h8l4 4v14H6z"], ["Réglages", "M4 7h16M4 17h16M9 4v6M15 14v6"], ["Live Apply", "M13 2L3 14h7l-1 8 10-12h-7z"]];
const PROPS: [string, string, string[]?][] = [["max-players", "Joueurs maximum"], ["difficulty", "Difficulté", ["peaceful", "easy", "normal", "hard"]], ["gamemode", "Mode de jeu", ["survival", "creative", "adventure", "spectator"]], ["pvp", "PvP", ["true", "false"]], ["white-list", "Liste blanche", ["true", "false"]], ["view-distance", "Distance de vue"]];
const IDEAS = ["Passe en difficile", "Limite à 50 joueurs", "Ajoute WorldGuard", "Change le MOTD"];
const card = "rounded-xl border border-zinc-200 bg-white p-4 shadow-sm";
const field = "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm";
const dark = "rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40";
const prop = (p: SeedPack, k: string) => p.files.find((f) => f.path === "server.properties")?.content.match(new RegExp(`^${k}=(.*)$`, "m"))?.[1].trim() ?? "";
const motd = (p: SeedPack) => (prop(p, "motd").replace(/\\u00A7/gi, "§") || p.motd.formatted).split(/\\n|\n/);

export function Dashboard() {
  const [servers, setServers] = useState<Server[] | null>(null);
  const [id, setId] = useState("");
  const [view, setView] = useState(0);
  const [path, setPath] = useState("server.properties");
  const [changed, setChanged] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [user, setUser] = useState("");
  const [credits, setCredits] = useState("");
  const [query, setQuery] = useState("");
  const [ips, setIps] = useState<Record<string, string>>({});
  const [live, setLive] = useState<Record<string, { online: number; max: number }>>({});

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return setServers([]);
      setUser(session.user.email ?? "");
      try { setIps(JSON.parse(localStorage.getItem("seedai-ips") ?? "{}")); } catch {}
      supabase.from("profiles").select().single().then(({ data: p }) => p && setCredits(`${p.free + p.pack} crédit(s)${p.pro_until && new Date(p.pro_until) > new Date() ? `, ${20 - p.pro_used}/20 Pro` : ""}`));
      const { data, error } = await supabase.from("servers").select("id,pack,edits").order("created_at", { ascending: false });
      if (error) setNote(error.code === "PGRST205" ? "La table « servers » manque dans Supabase : exécutez le fichier dashboard.sql." : `Chargement impossible (${error.code} : ${error.message})`);
      const list = (data ?? []) as Server[];
      let local: (SeedPack & { id?: string }) | null = null;
      try { local = JSON.parse(sessionStorage.getItem("seedai-pack") ?? "null"); } catch {}
      if (local && (error || !local.id)) list.unshift({ id: "local", pack: local, edits: 0 });
      setServers(list);
      setId(list.find((x) => x.id === local?.id)?.id ?? list[0]?.id ?? "");
    })();
  }, []);

  useEffect(() => {
    for (const [key, ip] of Object.entries(ips)) if (ip) fetch(`https://api.mcsrvstat.us/3/${encodeURIComponent(ip)}`).then((r) => r.json())
      .then((d) => setLive((l) => { const next = { ...l }; if (d.online) next[key] = d.players; else delete next[key]; return next; })).catch(() => {});
  }, [ips]);

  const server = servers?.find((s) => s.id === id);
  const pack = server?.pack;
  const file = pack?.files.find((f) => f.path === path) ?? pack?.files[0];
  const select = (next: string) => { setId(next); setChanged([]); setNote(""); setView(0); };

  async function send(body: { message?: string; props?: object }) {
    setBusy(true); setNote("Modification en cours…");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/edit", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ id, ...body }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setServers((list) => list!.map((s) => s.id === id ? { ...s, pack: data.pack, edits: s.edits + (body.message ? 1 : 0) } : s));
      setChanged(data.changed); setNote(`${data.reply} Retéléchargez le zip et réinstallez-le.`); setMessage("");
    } catch (e) { setNote((e as Error).message); }
    setBusy(false);
  }

  async function download() {
    setBusy(true);
    try {
      const missing = await downloadZip(pack!, setNote);
      setNote(missing.length ? `Zip créé. À ajouter à la main : ${missing.join(", ")}.` : "Zip créé.");
    } catch { setNote("Le zip n’a pas pu être créé."); }
    setBusy(false);
  }

  async function account(e: FormEvent<HTMLFormElement>, key: "email" | "password") {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ [key]: new FormData(e.currentTarget).get(key) as string });
    setNote(error ? error.message : key === "email" ? "Confirmez depuis l’email reçu." : "Mot de passe modifié.");
  }

  const entry = (s: Server) => (
    <button key={s.id} onClick={() => select(s.id)} className="flex w-full items-center gap-3 rounded-lg border-2 border-zinc-600 bg-[#1b1410] p-3 text-left font-pixel hover:border-grass-400">
      <img src={bloc.src} alt="" className="size-14" />
      <span className="min-w-0 flex-1"><span className="block truncate text-white">{s.pack.projectName}</span>{motd(s.pack).slice(0, 2).map((l, i) => <span key={i} className="block truncate text-sm">{line(l)}</span>)}</span>
      <span className="self-start text-right text-sm text-zinc-400" title={live[s.id] ? "En ligne" : "Ajoutez l’adresse dans Réglages"}>{live[s.id]?.online ?? "?"}/{live[s.id]?.max ?? (prop(s.pack, "max-players") || "?")}
        <span className="flex items-end justify-end gap-0.5">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={`w-1 ${live[s.id] ? "bg-grass-400" : "bg-zinc-600"}`} style={{ height: 3 + i * 2 }} />)}</span></span>
    </button>
  );

  if (!servers) return <p className="p-10 text-center">Chargement…</p>;

  return (
    <div className="grid min-h-screen bg-[#0d100d] lg:grid-cols-[15rem_1fr]">
      <aside className="flex flex-col gap-1 p-3 text-sm text-zinc-300 lg:sticky lg:top-0 lg:h-screen">
        <a href="/" className="mb-3 flex items-center gap-2 font-pixel text-2xl text-white"><img src={bloc.src} alt="" className="size-8" />Seed<span className="-ml-2 text-grass-400">AI</span></a>
        <input className="mb-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2" placeholder="Chercher un serveur" aria-label="Chercher un serveur" value={query} onChange={(e) => { setQuery(e.target.value); setView(1); }} />
        {NAV.map(([label, d], i) => <button key={label} onClick={() => setView(i)} className={`flex items-center gap-3 rounded-lg px-3 py-2 font-medium ${view === i ? "bg-white/10 text-white" : "hover:bg-white/5"} ${i === 3 ? "lg:mt-auto" : ""}`}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d={d} /></svg>{label}</button>)}
        <div className="mt-2 rounded-xl bg-gradient-to-b from-transparent to-grass-800 p-3">
          <p className="truncate text-xs text-zinc-400">{user}</p><p className="my-1 font-semibold text-white">{credits}</p>
          {credits.includes("Pro") && <button type="button" className="text-xs text-zinc-400 underline" onClick={() => startCheckout("pro").then((m) => m && alert(m))}>Gérer mon abonnement</button>}
          <a href="/#pricing" className="block rounded-full bg-white py-2 text-center font-semibold text-black">Voir les offres</a>
        </div>
      </aside>

      <main className="min-w-0 space-y-4 bg-[#f1f2f0] p-4 text-zinc-900 [color-scheme:light] md:p-6 lg:m-2 lg:ml-0 lg:rounded-2xl">
        <header className="flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-lg font-bold">{NAV[view][0]}</h1>
          {pack && <><select aria-label="Serveur" className={`${field} !w-auto`} value={id} onChange={(e) => { setId(e.target.value); setChanged([]); }}>{servers.map((s) => <option key={s.id} value={s.id}>{s.pack.projectName}</option>)}</select>
            <button onClick={download} disabled={busy} className={dark}>Télécharger .zip</button></>}
          <a href="/#creer" className={dark}>+ Nouveau serveur</a>
        </header>

        {(view === 0 || view === 2) && <section className={`${card} mx-auto max-w-3xl !rounded-2xl text-center`}>
          <h2 className="font-pixel text-2xl">✦ Que voulez-vous changer ?</h2>
          <form className="mt-3 rounded-2xl border border-zinc-300 p-2 shadow-md focus-within:border-grass-500" onSubmit={(e) => { e.preventDefault(); send({ message }); }}>
            <textarea rows={2} maxLength={1000} className="w-full resize-none bg-transparent p-2 text-left outline-none" aria-label="Demande à l’IA" placeholder="Décrivez la modification à l’IA…" value={message} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
            <div className="flex items-center justify-between gap-2"><span className="px-2 text-xs text-zinc-500">{server && id !== "local" ? credits.includes("Pro") ? `${server.edits} modifications (illimité)` : `${server.edits}/3 modifications (48 h)` : "Disponible sur un serveur enregistré"}</span>
              <button className={dark} disabled={busy || !server || id === "local" || message.trim().length < 3}>{busy ? "Réflexion…" : "Envoyer ↑"}</button></div>
          </form>
          <div className="mt-3 flex flex-wrap justify-center gap-2">{IDEAS.map((t) => <button key={t} onClick={() => setMessage(t)} className="rounded-full border border-zinc-200 px-3 py-1 text-sm text-zinc-600 hover:bg-zinc-100">{t}</button>)}</div>
        </section>}
        {note && <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">{note}</p>}

        {view === 4 ? <LiveApply /> : view === 1 ? <div className="grid gap-4 xl:grid-cols-2">
          {servers.filter((s) => s.pack.projectName.toLowerCase().includes(query.toLowerCase())).map((s) => <div key={s.id} className={card}>{entry(s)}<p className="mt-2 text-sm text-zinc-500">{s.pack.platform} {s.pack.minecraftVersion}</p></div>)}
          <a href="/#creer" className="grid min-h-28 place-items-center rounded-xl border-2 border-dashed border-zinc-300 font-pixel">+ Créer un serveur</a>
        </div>
        : view === 3 ? <div className="grid max-w-4xl gap-4 md:grid-cols-2">
          {pack && <section className={`${card} space-y-3`}><h2 className="font-semibold">Adresse du serveur</h2>
            <input key={id} className={field} placeholder="play.monserveur.fr" defaultValue={ips[id] ?? ""} onBlur={(e) => { const next = { ...ips, [id]: e.target.value.trim() }; setIps(next); setLive(({ [id]: _, ...rest }) => rest); localStorage.setItem("seedai-ips", JSON.stringify(next)); }} />
            <p className="text-xs text-zinc-500">Affiche les joueurs connectés via mcsrvstat.us. Enregistrée sur cet appareil.</p></section>}
          {pack && <form key={id + pack.files[0]?.content} className={`${card} space-y-2`} onSubmit={(e) => { e.preventDefault(); send({ props: Object.fromEntries([...new FormData(e.currentTarget)].filter(([, v]) => v)) }); }}>
            <h2 className="font-semibold">Jeu</h2>
            {PROPS.map(([key, label, options]) => <label key={key} className="block text-sm">{label}{options ? <select name={key} className={field} defaultValue={prop(pack, key)}><option value="">Par défaut</option>{options.map((o) => <option key={o}>{o}</option>)}</select> : <input name={key} type="number" min={key === "view-distance" ? 3 : 1} max={key === "view-distance" ? 32 : 999} className={field} defaultValue={prop(pack, key)} />}</label>)}
            <button className={dark} disabled={busy || id === "local"}>Enregistrer</button></form>}
          {(["email", "password"] as const).map((key) => <form key={key} className={`${card} space-y-3`} onSubmit={(e) => account(e, key)}><h2 className="font-semibold">{key === "email" ? "Email" : "Mot de passe"}</h2>
            <input name={key} type={key} required minLength={key === "password" ? 8 : undefined} className={field} placeholder={key === "email" ? user : "8 caractères minimum"} /><button className={dark}>Modifier</button></form>)}
          <button className={`${card} text-left text-sm font-semibold text-red-700`} onClick={async () => { await supabase.auth.signOut(); sessionStorage.removeItem("seedai-pack"); location.href = "/connexion"; }}>Se déconnecter</button>
        </div>
        : !pack ? <p className={card}>{user ? "Aucun serveur pour l’instant." : <a href="/connexion" className="underline">Connectez-vous pour voir vos serveurs.</a>}</p>
        : view === 2 ? <section className={`${card} grid gap-3 md:grid-cols-[14rem_1fr]`}>
          <div className="max-h-[30rem] overflow-auto">{pack.files.map((f) => <button key={f.path} title={f.path} onClick={() => setPath(f.path)} className={`block w-full truncate rounded-lg px-3 py-2 text-left text-sm ${f === file ? "bg-zinc-100 font-semibold" : ""}`}>{changed.includes(f.path) && <span className="text-amber-600">● </span>}{f.path}</button>)}</div>
          <pre className="h-[30rem] min-w-0 overflow-auto whitespace-pre-wrap rounded-lg bg-[#0d100d] p-4 text-xs leading-6 text-zinc-200">{file?.content}</pre>
        </section> : <>
          <div className="grid gap-3 sm:grid-cols-4">{[["Joueurs en ligne", live[id]?.online ?? "—"], ["Plugins", pack.plugins.length], ["Fichiers", pack.files.length], ["Modifications IA", server!.edits]].map(([label, value]) => <div key={label} className={card}><p className="text-sm font-semibold">{label}</p><p className="text-2xl font-bold">{value}</p></div>)}</div>
          {entry(server!)}
          <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
            <section className={card}><h2 className="mb-2 font-semibold">Plugins</h2><ul className="divide-y divide-zinc-100 text-sm">{pack.plugins.map((p) => <li key={p.name} className="py-2"><a href={p.officialUrl} target="_blank" rel="noreferrer" className="font-medium text-blue-700">{p.name}</a><p className="text-zinc-500">{p.purpose}</p></li>)}</ul></section>
            <section className={`${card} self-start`}><h2 className="mb-2 font-semibold">Configuration</h2><dl className="text-sm">{PROPS.map(([key, label]) => <div key={key} className="flex justify-between rounded px-2 py-2 odd:bg-zinc-50"><dt className="text-blue-700">{label}</dt><dd className="font-semibold">{prop(pack, key) || "—"}</dd></div>)}</dl></section>
          </div>
          <section className={card}><h2 className="mb-2 font-semibold">À vérifier</h2><ul className="list-disc pl-5 text-sm">{pack.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></section>
        </>}
      </main>
    </div>
  );
}
