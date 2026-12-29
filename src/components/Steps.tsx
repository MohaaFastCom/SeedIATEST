"use client";
import { useEffect, useRef } from "react";

const STEPS = [
  { name: "Décrivez", text: "Écrivez votre idée et choisissez la version.", video: "decrivez" },
  { name: "Téléchargez", text: "Récupérez le zip préparé pour vous.", video: "telechargez" },
  { name: "Jouez", text: "Déposez-le chez votre hébergeur Paper et démarrez.", video: "jouez" },
];

export function Steps() {
  const ref = useRef<HTMLElement>(null);

  // Les vidéos ne se chargent et ne tournent que lorsqu'elles sont à l'écran
  useEffect(() => {
    const videos = ref.current!.querySelectorAll("video");
    videos.forEach((v) => (v.muted = true));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      videos.forEach((v) => (v.controls = true));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        const v = target as HTMLVideoElement;
        if (!isIntersecting) return v.pause();
        v.play().catch((e) => { if (e.name === "NotAllowedError") v.controls = true; });
      });
    }, { threshold: 0.4 });
    videos.forEach((v) => observer.observe(v));
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} id="etapes" className="mx-auto grid max-w-6xl scroll-mt-20 gap-4 px-4 pb-24 md:grid-cols-3">
      {STEPS.map(({ name, text, video }, i) => {
        const delay = { animationDelay: `${-i * 1.6}s` };
        return (
          <article key={name} className="carte-verte flex flex-col rounded-2xl p-4 sm:p-5">
            <div className="relative">
              <div aria-hidden style={delay} className="ombre absolute inset-x-5 -bottom-6 h-7 rounded-[50%] bg-black/70 blur-lg" />
              <div style={delay} className="flotte relative overflow-hidden rounded-xl border border-white/15 bg-black shadow-[0_24px_40px_-12px_rgba(0,0,0,0.85)]">
                <video className="block aspect-[16/10] w-full object-cover" src={`/videos/${video}.mp4`} poster={`/videos/${video}.jpg`} aria-label={`Démonstration de l'étape ${name}`} muted loop playsInline preload="none" />
              </div>
            </div>
            <div className="mt-auto pt-20">
              <h3 className="font-pixel text-2xl text-white">{i + 1}. {name}</h3>
              <p className="mt-2 text-sm text-white">{text}</p>
            </div>
          </article>
        );
      })}
    </section>
  );
}
