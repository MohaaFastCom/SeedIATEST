"use client";
import { startCheckout } from "@/lib/checkout";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import bloc from "@/assets/bloc.webp";
import { supabase } from "@/lib/supabase";
import { TOKEN_COST } from "@/lib/tokens";
import { api, LiveApply, STATUS, type LiveState, type Task } from "./LiveApply";

type Server = { id: string; name: string };
const NAV = [["Live Apply", "M13 2L3 14h7l-1 8 10-12h-7z"], ["Mes serveurs", "M4 4h16v6H4zM4 14h16v6H4z"], ["Historique", "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"], ["Réglages", "M4 7h16M4 17h16M9 4v6M15 14v6"]];
const card = "rounded-xl border border-zinc-200 bg-white p-4 shadow-sm";
const field = "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm";
const dark = "rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40";

function History({ tasks }: { tasks: Task[] }) {
  if (!tasks.length) return <p className="text-sm text-zinc-500">Aucune demande pour ce serveur. Lancez la première depuis Live Apply.</p>;
  return <ul className="divide-y divide-zinc-100 text-sm">{tasks.map((t) => <li key={t.id} className="py-2">
    <p className="flex justify-between gap-3"><span className="min-w-0 truncate font-medium">{t.prompt ?? "Annulation (Undo)"}</span><span className={`shrink-0 ${t.status === "done" ? "text-grass-800" : t.status === "failed" || t.status === "rejected" ? "text-red-700" : "text-zinc-500"}`}>{STATUS[t.status] ?? t.status}</span></p>
    <p className="text-zinc-500">{new Date(t.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}{t.results.length > 0 && ` : ${t.results.map((r) => r.message).join(", ")}`}</p>
  </li>)}</ul>;
}

function Insights({ tasks, online, status, tokens }: { tasks: Task[]; online?: number; status: string; tokens?: number }) {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * 86_400_000); return { name: d.toLocaleDateString("fr-FR", { weekday: "short" }), n: tasks.filter((t) => new Date(t.created_at).toDateString() === d.toDateString()).length }; });
  const max = Math.max(1, ...days.map((d) => d.n)), ended = tasks.filter((t) => ["done", "failed", "rejected"].includes(t.status));
  const stats = [["SeedBridge", status], ["Joueurs en ligne", online ?? "—"], ["Demandes possibles", tokens === undefined ? "—" : Math.floor(tokens / TOKEN_COST)], ["Réussite", ended.length ? `${Math.round(100 * ended.filter((t) => t.status === "done").length / ended.length)} %` : "—"]];
  return <div className="grid gap-4 xl:grid-cols-2">
    <dl className="grid grid-cols-2 gap-3">{stats.map(([k, v]) => <div key={k} className={card}><dt className="text-sm text-zinc-500">{k}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd></div>)}</dl>
    <section className={card}><h2 className="text-sm text-zinc-500">Demandes sur 7 jours (20 dernières)</h2>
      <div className="mt-3 flex h-28 items-end gap-2">{days.map((d, i) => <div key={i} className="flex h-full flex-1 flex-col justify-end text-center text-xs text-zinc-500"><span>{d.n || ""}</span><i className="block rounded-t bg-gradient-to-t from-sky-500 to-grass-400" style={{ height: `${Math.max(3, 70 * d.n / max)}%` }} />{d.name}</div>)}</div></section>
  </div>;
}

export function Dashboard() {
  const [servers, setServers] = useState<Server[] | null>(null);
  const [id, setId] = useState("");
  const [view, setView] = useState(0);
  const [note, setNote] = useState("");
  const [user, setUser] = useState("");
  const [query, setQuery] = useState("");
  const [ips, setIps] = useState<Record<string, string>>({});
  const [players, setPlayers] = useState<Record<string, { online: number; max: number }>>({});
  const [live, setLive] = useState<{ id: string; data: LiveState } | null>(null);
  const [tick, setTick] = useState(0);
  const nameInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return setServers([]);
      setUser(session.user.email ?? "");
      try { setIps(JSON.parse(localStorage.getItem("seedai-ips") ?? "{}")); } catch {}
      if (new URLSearchParams(location.search).has("paiement")) setNote("Paiement reçu. Vos tokens apparaissent dès la confirmation de Stripe.");
      const { data, error } = await supabase.from("servers").select("id,name").order("created_at", { ascending: false });
      if (error) setNote(["PGRST205", "42703"].includes(error.code) ? "Base à mettre à jour : exécutez supabase/tokens.sql dans Supabase." : `Chargement impossible (${error.code} : ${error.message})`);
      const list = (data ?? []) as Server[];
      const last = localStorage.getItem("seedai-server");
      setServers(list);
      setId(list.find((x) => x.id === last)?.id ?? list[0]?.id ?? "");
    })();
  }, []);

  // État live, solde compris : relu en continu tant que l'onglet est visible
  const refresh = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => {
    if (!user) return;
    let stop = false, timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      if (!document.hidden) try { const data = await api(`/api/live?serverId=${id}`); if (!stop) setLive({ id, data }); } catch (e) { if (!stop) setNote((e as Error).message); }
      if (!stop) timer = setTimeout(load, 1500);
    };
    load();
    return () => { stop = true; clearTimeout(timer); };
  }, [id, user, tick]);

  useEffect(() => {
    for (const [key, ip] of Object.entries(ips)) if (ip) fetch(`https://api.mcsrvstat.us/3/${encodeURIComponent(ip)}`).then((r) => r.json())
      .then((d) => setPlayers((l) => { const next = { ...l }; if (d.online) next[key] = d.players; else delete next[key]; return next; })).catch(() => {});
  }, [ips]);

  const server = servers?.find((s) => s.id === id);
  const state = live && live.id === id ? live.data : null; // jamais l'état d'un autre serveur
  const tokens = live?.data.tokens;
  const status = state?.online ? "Connecté" : state?.paired ? "Hors ligne" : state ? "Non appairé" : "…";
  const select = (next: string) => { setId(next); localStorage.setItem("seedai-server", next); setNote(""); setView(0); };
  const newServer = () => { setView(1); requestAnimationFrame(() => nameInput.current?.focus()); };

  async function createServer(name: string) {
    const { id: created } = await api("/api/servers", { name });
    setServers((list) => [{ id: created, name }, ...(list ?? [])]);
    setId(created);
    localStorage.setItem("seedai-server", created);
    return created as string;
  }
  const ensureServer = async () => id || createServer("Mon serveur");

  async function submitServer(e: FormEvent<HTMLFormElement>, rename?: string) {
    e.preventDefault();
    const form = e.currentTarget, name = String(new FormData(form).get("name")).trim();
    try {
      if (rename) {
        await api("/api/servers", { id: rename, name });
        setServers((list) => list!.map((s) => s.id === rename ? { ...s, name } : s));
        setNote("Nom enregistré.");
      } else { await createServer(name); form.reset(); setNote(""); setView(0); }
    } catch (error) { setNote((error as Error).message); }
  }

  async function account(e: FormEvent<HTMLFormElement>, key: "email" | "password") {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ [key]: new FormData(e.currentTarget).get(key) as string });
    setNote(error ? error.message : key === "email" ? "Confirmez depuis l’email reçu." : "Mot de passe modifié.");
  }

  const entry = (s: Server) => {
    const current = s.id === id, info = players[s.id];
    const color = !current ? "text-zinc-500" : state?.online ? "text-grass-800" : state?.paired ? "text-amber-600" : "text-zinc-400";
    return (
      <button key={s.id} onClick={() => select(s.id)} className="flex w-full items-center gap-3 rounded-lg border border-zinc-200 bg-white p-3 text-left hover:border-zinc-400">
        <img src={bloc.src} alt="" className="size-9" />
        <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-zinc-900">{s.name}</span><span className={`block truncate text-sm ${color}`}>{current ? `SeedBridge : ${status.toLowerCase()}` : ips[s.id] || "Choisir ce serveur"}</span></span>
        <span className="self-start text-right text-sm text-zinc-400" title={info ? "En ligne" : "Ajoutez l’adresse dans Réglages"}>{info?.online ?? "?"}/{info?.max ?? "?"}
          <span className="flex items-end justify-end gap-0.5">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={`w-1 ${info || (current && state?.online) ? "bg-grass-400" : "bg-zinc-600"}`} style={{ height: 3 + i * 2 }} />)}</span></span>
      </button>
    );
  };

  if (!servers) return <p className="p-10 text-center">Chargement…</p>;

  return (
    <div className="dash grid min-h-screen bg-white text-zinc-900 [color-scheme:light] lg:grid-cols-[15rem_1fr]">
      <aside className="flex flex-col gap-1 p-3 border-r border-zinc-200 bg-[#f8f8f9] text-sm text-zinc-600 lg:sticky lg:top-0 lg:h-screen">
        <a href="/" className="mb-3 flex items-center gap-2 font-pixel text-2xl text-zinc-900"><img src={bloc.src} alt="" className="size-8" />Seed<span className="-ml-2 text-grass-400">AI</span></a>
        <input className="mb-3 rounded-lg border border-zinc-200 bg-white px-3 py-2" placeholder="Chercher un serveur" aria-label="Chercher un serveur" value={query} onChange={(e) => { setQuery(e.target.value); setView(1); }} />
        {NAV.map(([label, d], i) => <button key={label} onClick={() => setView(i)} className={`flex items-center gap-3 rounded-lg px-3 py-2 font-medium ${view === i ? "bg-zinc-200/70 text-zinc-900" : "hover:bg-zinc-100"} ${i === 3 ? "lg:mt-auto" : ""}`}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d={d} /></svg>{label}</button>)}
        <div className="mt-2 rounded-xl border border-zinc-200 bg-white p-3">
          <p className="truncate text-xs text-zinc-400">{user}</p><p className="my-1 font-semibold text-zinc-900"><span className="text-2xl tabular-nums">{tokens ?? "…"}</span> tokens</p>
          {state?.subscribed && <button type="button" className="mb-2 text-xs text-zinc-500 underline" onClick={() => startCheckout("sub").then((m) => m && setNote(m))}>Gérer mon abonnement</button>}
          <a href="/#pricing" className="block rounded-lg bg-zinc-900 py-2 text-center font-semibold text-white">Voir les offres</a>
        </div>
      </aside>

      <main className="min-w-0 space-y-5 p-4 md:p-6">
        <header className="flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-lg font-bold">{NAV[view][0]}</h1>
          {user && <span className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold"><span aria-hidden className="text-grass-800">◆ </span>{tokens ?? "…"} tokens</span>}
          {server && <select aria-label="Serveur" className={`${field} !w-auto`} value={id} onChange={(e) => { setId(e.target.value); localStorage.setItem("seedai-server", e.target.value); }}>{servers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}
          <a href="/SeedBridge.jar" download className={dark}>↓ SeedBridge.jar</a>
          {user && <button onClick={newServer} className={dark}>+ Nouveau serveur</button>}
        </header>
        {note && <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">{note}</p>}

        {!user ? <p className={card}><a href="/connexion" className="underline">Connectez-vous pour piloter votre serveur.</a></p>
        : view === 0 ? <>
          <LiveApply serverId={id} state={state} ensureServer={ensureServer} refresh={refresh} />
          {server && <>
            <Insights tasks={state?.tasks ?? []} online={players[id]?.online} status={status} tokens={tokens} />
            <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
              <section className={`${card} min-w-0`}><h2 className="mb-2 font-semibold">Dernières demandes</h2><History tasks={state?.tasks.slice(0, 5) ?? []} /></section>
              <section className={`${card} min-w-0 self-start`}><h2 className="mb-2 font-semibold">En jeu</h2><dl className="text-sm">{[["/seed pair CODE", "Appairer le serveur"], ["/seed undo", "Annuler la dernière opération"]].map(([cmd, text]) => <div key={cmd} className="rounded px-2 py-2 odd:bg-zinc-50"><dt className="font-semibold">{cmd}</dt><dd className="text-zinc-500">{text}</dd></div>)}</dl>
                <p className="mt-2 text-xs text-zinc-500">Pour construire ou changer une règle, restez connecté avec le compte qui a fait l’appairage.</p></section>
            </div>
          </>}
        </>
        : view === 1 ? <div className="grid gap-4 xl:grid-cols-2">
          {servers.filter((s) => s.name.toLowerCase().includes(query.toLowerCase())).map((s) => <div key={s.id} className={card}>{entry(s)}</div>)}
          <form onSubmit={(e) => submitServer(e)} className="grid min-h-28 content-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 p-4">
            <label htmlFor="nouveau" className="text-center font-semibold">+ Créer un serveur</label>
            <input id="nouveau" ref={nameInput} name="name" required maxLength={40} className={field} placeholder="RoyaumeMédiéval" />
            <button className={dark}>Créer</button>
          </form>
        </div>
        : view === 2 ? <section className={`${card} min-w-0 break-words`}><h2 className="mb-2 font-semibold">{server ? server.name : "Historique"}</h2><History tasks={state?.tasks ?? []} /></section>
        : <div className="grid max-w-4xl gap-4 md:grid-cols-2">
          {server && <form key={"name" + id} className={`${card} space-y-3`} onSubmit={(e) => submitServer(e, id)}><h2 className="font-semibold">Nom du serveur</h2>
            <input name="name" required maxLength={40} className={field} defaultValue={server.name} /><button className={dark}>Renommer</button></form>}
          {server && <section className={`${card} space-y-3`}><h2 className="font-semibold">Adresse du serveur</h2>
            <input key={id} className={field} placeholder="play.monserveur.fr" defaultValue={ips[id] ?? ""} onBlur={(e) => { const next = { ...ips, [id]: e.target.value.trim() }; setIps(next); setPlayers(({ [id]: _, ...rest }) => rest); localStorage.setItem("seedai-ips", JSON.stringify(next)); }} />
            <p className="text-xs text-zinc-500">Affiche les joueurs connectés via mcsrvstat.us. Enregistrée sur cet appareil.</p></section>}
          {(["email", "password"] as const).map((key) => <form key={key} className={`${card} space-y-3`} onSubmit={(e) => account(e, key)}><h2 className="font-semibold">{key === "email" ? "Email" : "Mot de passe"}</h2>
            <input name={key} type={key} required minLength={key === "password" ? 8 : undefined} className={field} placeholder={key === "email" ? user : "8 caractères minimum"} /><button className={dark}>Modifier</button></form>)}
          <button className={`${card} text-left text-sm font-semibold text-red-700`} onClick={async () => { await supabase.auth.signOut(); location.href = "/connexion"; }}>Se déconnecter</button>
        </div>}
      </main>
    </div>
  );
}
