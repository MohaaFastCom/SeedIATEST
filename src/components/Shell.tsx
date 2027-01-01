"use client";
type P = { view: number; setView: (v: number) => void; tokens?: number; user: string; servers: { id: string; name: string }[]; id: string; select: (id: string) => void; done: boolean[] };

const ICONS = ["M13 2L3 14h7l-1 8 10-12h-7z", "M4 4h16v6H4zM4 14h16v6H4z", "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z", "M4 7h16M4 17h16M9 4v6M15 14v6", "M12 20V5M6 11l6-6 6 6", "M4 12h16v9H4zM2 7h20v5H2zM12 7v14"];
const RAIL: [number, string][] = [[0, "Live"], [1, "Serveurs"], [2, "Historique"], [5, "Parrainer"], [3, "Réglages"], [4, "Recharger"]];
const Icon = ({ i }: { i: number }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d={ICONS[i]} /></svg>;
const Dot = ({ ok, now }: { ok: boolean; now?: boolean }) => <i className={`grid size-4 shrink-0 place-items-center rounded-full text-[10px] not-italic ${ok ? "bg-[#5f9160] text-[#fff]" : now ? "border border-dashed border-[#5f9160]" : "border border-zinc-200"}`}>{ok && "✓"}</i>;

export function Sidebar({ view, setView, tokens, user, servers, id, select, done }: P) {
  const steps: [string, number][] = [["Créer un serveur", 1], ["Connecter SeedBridge", 0], ["Envoyer une demande", 0], ["Inviter un ami", 5]];
  const all = [...done, typeof window !== "undefined" && !!localStorage.getItem("seedai-shared")];
  const n = all.filter(Boolean).length, next = all.indexOf(false);
  const row = (on: boolean) => `flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${on ? "bg-zinc-200 font-semibold" : "hover:bg-zinc-100"}`;
  return (
    <>
      <nav aria-label="Navigation" className="m-2 flex gap-1 overflow-x-auto rounded-2xl bg-[#0d0d0f] p-1.5 lg:sticky lg:top-2 lg:mr-0 lg:h-[calc(100vh-1rem)] lg:flex-col">
        <a href="/" aria-label="Accueil" className="grid shrink-0 place-items-center py-1 lg:mb-2"><img src="/seedai-symbol.png" alt="SeedAI" className="levite w-11" /></a>
        {RAIL.map(([v, label], i) => (
          <button key={v} onClick={() => setView(v)} aria-current={view === v ? "page" : undefined} className={`flex min-w-16 flex-col items-center gap-1 rounded-xl py-2 text-[11px] ${i === 3 ? "lg:mt-auto" : ""} ${view === v ? "bg-[#26262b] text-[#fff] shadow-[0_0_22px_rgb(142_229_63/.35)]" : "text-[#9a9aa3] hover:text-[#fff]"}`}><Icon i={v} />{label}</button>
        ))}
      </nav>
      <aside className="my-2 hidden flex-col gap-1 overflow-y-auto rounded-2xl border border-zinc-200 bg-[#f8f8f8] p-3 text-sm lg:sticky lg:top-2 lg:flex lg:h-[calc(100vh-1rem)]">
        <p className="marque mb-2 px-2 text-xl">Seed<span className="text-grass-400">AI</span></p>
        {["Live Apply", "Mes serveurs", "Historique"].map((label, i) => <button key={label} onClick={() => setView(i)} className={row(view === i)}><Icon i={i} />{label}</button>)}
        <p className="mt-4 px-3 text-xs text-zinc-500">Serveurs</p>
        {servers.map((s) => <button key={s.id} onClick={() => select(s.id)} className={row(s.id === id)}><i className="size-2 rounded-full bg-grass-500" /><span className="truncate">{s.name}</span></button>)}
        <button onClick={() => setView(4)} className="mt-auto flex shrink-0 items-center gap-3 rounded-xl border border-[#5f9160] bg-gradient-to-br from-[#e4f8de] to-[#fff] p-3 text-left">
          <b className="rounded-md bg-[#5f9160] px-2 py-0.5 text-[11px] text-[#0f230e]">PRO</b>
          <span className="min-w-0 flex-1"><b className="block">Passez à la vitesse sup.</b><span className="block truncate text-xs text-zinc-500">Packs de tokens dès 4,90 €</span></span>
          <span aria-hidden className="text-xl text-[#5f9160]">›</span>
        </button>
        {n < 4 && <div className="shrink-0 rounded-xl border border-zinc-200 bg-[#fff] pb-1">
          <p className="mb-1 flex items-center gap-2.5 border-b border-zinc-200 px-3 py-2.5 font-semibold"><Dot ok={false} />Bien démarrer<span className="ml-auto">{n}/4</span></p>
          {steps.map(([label, v], i) => <button key={label} onClick={() => setView(v)} className={`flex w-full items-center gap-2.5 px-3 py-1.5 text-left hover:bg-zinc-100 ${all[i] ? "text-[#a1a1aa] line-through" : i === next ? "font-medium" : "text-[#a1a1aa]"}`}><Dot ok={all[i]} now={i === next} />{label}</button>)}
        </div>}
        <div className="mt-2 flex shrink-0 items-center justify-between gap-2 border-t border-zinc-200 px-1 pt-3 text-xs">
          <span className="min-w-0 truncate text-zinc-500">{user}</span><b className="shrink-0">{tokens ?? "…"} tokens</b>
        </div>
      </aside>
    </>
  );
}
