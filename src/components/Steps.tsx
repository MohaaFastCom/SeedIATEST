"use client";
import { useEffect, useRef, useState } from "react";

const STEPS = [
  { name: "Connectez", title: "Connectez votre serveur", text: "Glissez SeedBridge.jar dans plugins/, redémarrez, puis tapez /seed pair en jeu.", sky: "linear-gradient(#2f7fd6,#8cc8ff)" },
  { name: "Demandez", title: "Demandez", text: "Écrivez ce que vous voulez en français. L'IA construit et configure en direct.", sky: "linear-gradient(#17391a,#3f8f22)" },
  { name: "Jouez", title: "Jouez", text: "C'est déjà en jeu. Invitez vos amis et profitez de votre monde.", sky: "linear-gradient(#0b0d14,#232a45)" },
];

export function Steps() {
  const root = useRef<HTMLElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const bars = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [calm, setCalm] = useState(false);
  const [locked, setLocked] = useState(false);
  const [done, setDone] = useState(false);
  const over = useRef(false), ignore = useRef(0);

  const finish = (skip: boolean) => {
    if (over.current) return;
    over.current = true; setDone(true); setLocked(false);
    document.documentElement.style.overflow = "";
    if (skip) requestAnimationFrame(() => root.current?.nextElementSibling?.scrollIntoView({ behavior: "smooth" }));
  };

  // Bloque la page le temps des trois vidéos
  useEffect(() => {
    if (!locked) return;
    scrollTo({ top: root.current!.offsetTop, behavior: "instant" });
    document.documentElement.style.overflow = "hidden";
    const block = (e: Event) => e.preventDefault();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") finish(true); };
    addEventListener("wheel", block, { passive: false });
    addEventListener("touchmove", block, { passive: false });
    addEventListener("keydown", key);
    return () => { document.documentElement.style.overflow = ""; removeEventListener("wheel", block); removeEventListener("touchmove", block); removeEventListener("keydown", key); };
  }, [locked]);

  useEffect(() => {
    setCalm(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = root.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) over.current = true;
    let last = scrollY;
    const onScroll = () => {
      const y = scrollY, top = el.offsetTop;
      if (!over.current && Date.now() > ignore.current && last < top && y >= top - 40) setLocked(true);
      last = y;
    };
    // Un clic sur un lien du menu doit pouvoir traverser la section
    const click = (e: Event) => {
      const t = (e.target as Element).closest("a,button");
      if (t && !el.contains(t) && !t.matches('a[href$="#etapes"]')) ignore.current = Date.now() + 1500;
    };
    const seen = new IntersectionObserver(([x]) => setVisible(x.isIntersecting), { threshold: 0.5 });
    seen.observe(el);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("click", click, true);
    return () => { seen.disconnect(); removeEventListener("scroll", onScroll); removeEventListener("click", click, true); };
  }, []);

  useEffect(() => {
    if (calm) return;
    videos.current.forEach((v, i) => {
      if (!v) return;
      v.muted = true;
      if (i === active && visible) v.play().catch(() => { v.controls = true; finish(false); });
      else { v.pause(); if (i !== active) v.currentTime = 0; }
    });
  }, [active, visible, calm]);

  const go = (i: number) => {
    const v = videos.current[i];
    if (v) { v.currentTime = 0; v.play().catch(() => {}); }
    setActive(i);
    root.current!.style.setProperty("--p", String(i / 3));
  };

  const video = (i: number) => (
    <video ref={(v) => { videos.current[i] = v; }} className="block aspect-video w-full bg-black" src={`/videos/etape${i + 1}.mp4`} poster={`/videos/etape${i + 1}.jpg`} aria-label={`Vidéo de l'étape ${i + 1} : ${STEPS[i].name}`}
      muted loop={calm} playsInline onError={() => finish(false)} onEnded={() => { if (i < 2) go(i + 1); else finish(false); }} controls={calm} preload={Math.abs(i - active) <= 1 ? "metadata" : "none"}
      onTimeUpdate={(e) => { const v = e.currentTarget, b = bars.current[i]; if (b) b.style.width = `${(v.currentTime / v.duration) * 100}%`; if (i === active && v.duration) root.current?.style.setProperty("--p", String((i + v.currentTime / v.duration) / 3)); }} />
  );

  return (
    <section ref={root} id="etapes" className={`relative scroll-mt-0 ${calm ? "" : "h-svh"}`}>
      {calm ? (
        <div className="space-y-12 rounded-3xl bg-[#17191f] px-4 py-20 text-center">
          <h2 className="display text-5xl text-white">Comment faire</h2>
          {STEPS.map((s, i) => (
            <article key={s.name} className="mx-auto max-w-4xl">
              <h3 className="font-pixel text-2xl text-white">Étape {i + 1} : {s.title}</h3>
              <p className="my-3 text-white">{s.text}</p>
              {video(i)}
            </article>
          ))}
        </div>
      ) : (
        <div className="relative flex h-svh flex-col items-center justify-center gap-4 overflow-clip rounded-3xl px-4 pb-4 pt-20 text-center text-white">
          {STEPS.map((s, i) => (
            <div key={s.name} aria-hidden className="absolute inset-0 transition-opacity duration-700" style={{ background: s.sky, opacity: i === active ? 1 : 0 }} />
          ))}
          <div aria-hidden className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: active === 2 ? 0.7 : 0, backgroundImage: "radial-gradient(#fff 1px,transparent 1.5px),radial-gradient(#fff 1px,transparent 1.5px)", backgroundSize: "137px 149px,211px 193px" }} />
          {/* Soleil puis lune carrés, qui traversent le ciel au fil des vidéos */}
          <div aria-hidden className="absolute size-14 transition-colors duration-700" style={{ left: "calc(4% + var(--p, 0) * 84%)", top: "calc(22% - sin(var(--p, 0) * 180deg) * 12%)", background: active === 2 ? "#dfe6f5" : "#fff3a8", boxShadow: "0 0 60px 12px rgb(255 240 170 / .35)" }} />

          <header className="relative">
            <h2 className="display text-[length:clamp(2.2rem,6vw,4.2rem)] [text-shadow:0_4px_0_rgb(0_0_0/.25)]">Comment faire</h2>
            <div key={active} className="etape-texte" aria-live="polite">
              <h3 className="font-pixel mt-2 text-xl sm:text-2xl"><span className="text-grass-300">Étape {active + 1}</span> · {STEPS[active].title}</h3>
              <p className="mx-auto mt-1 max-w-xl text-balance text-sm font-semibold sm:text-base">{STEPS[active].text}</p>
            </div>
          </header>

          <div className="relative w-full" style={{ maxWidth: "min(64rem, calc((100svh - 23rem) * 16 / 9 + 1rem))", minWidth: "min(100%, 20rem)" }}>
            <div className="relative overflow-hidden rounded-2xl border-4 border-[#17191f] bg-black shadow-[0_40px_80px_-24px_rgb(0_0_0/.8)]">
              {STEPS.map((s, i) => (
                <div key={s.name} className={`transition duration-700 ${i ? "absolute inset-0" : ""} ${i === active ? "scale-100 opacity-100" : "pointer-events-none scale-110 opacity-0"}`}>{video(i)}</div>
              ))}
              {!done && <button type="button" onClick={() => finish(true)} className="font-pixel absolute right-3 top-3 z-10 rounded-lg border-2 border-white/60 bg-black/75 px-4 py-2 text-sm hover:bg-black">Passer ▶▶</button>}
              {/* Les blocs se cassent à chaque changement d'étape */}
              <div key={active} aria-hidden className="pointer-events-none absolute inset-0 grid grid-cols-8 grid-rows-5">
                {Array.from({ length: 40 }, (_, n) => (
                  <i key={n} className="etape-bloc" style={{ animationDelay: `${((n % 8) + Math.floor(n / 8) + ((n * 7) % 5)) * 35}ms`, background: n % 3 ? "#62c92a" : "#2c6a15" }} />
                ))}
              </div>
            </div>
          </div>

          <nav aria-label="Étapes" className="relative flex gap-1 rounded-xl bg-[#17191f]/90 p-1.5">
            {STEPS.map((s, i) => (
              <button key={s.name} onClick={() => go(i)} aria-current={i === active ? "step" : undefined} className={`font-pixel relative w-24 overflow-hidden rounded-md border-2 py-3 text-xs transition sm:w-36 sm:text-sm ${i === active ? "-translate-y-1 border-white bg-white/15" : "border-white/20 opacity-60 hover:opacity-100"}`}>
                {i + 1}. {s.name}
                <i ref={(b) => { bars.current[i] = b; }} className={`absolute bottom-0 left-0 h-1 w-0 bg-grass-400 ${i === active ? "" : "hidden"}`} />
              </button>
            ))}
          </nav>
          <div aria-hidden className="relative h-2 w-full max-w-md border-2 border-[#17191f] bg-black/50"><div className="h-full bg-grass-400 transition-[width] duration-300 ease-linear" style={{ width: "calc(var(--p, 0) * 100%)" }} /></div>
        </div>
      )}
    </section>
  );
}
