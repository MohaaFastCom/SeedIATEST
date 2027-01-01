import { PLUGIN } from "@/lib/download";
import { PluginTrust } from "@/components/PluginTrust";
function Block({ className }: { className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 32 36" className={`absolute ${className}`}>
      <path d="M16 0l16 9-16 9L0 9z" fill="#77ad4f" />
      <path d="M0 9l16 9v18L0 27z" fill="#634629" />
      <path d="M32 9L16 18v18l16-9z" fill="#48321d" />
      <path d="M0 9l16 9 16-9v5l-5 3v4l-5 2v-3l-6 4-6-4v3l-5-2v-4l-5-3z" fill="#557f38" />
    </svg>
  );
}

export function FinalCta() {
  return (
    <section className="relative overflow-hidden px-4 py-32 text-center">
      <Block className="left-[9%] top-20 w-14 -rotate-6" />
      <Block className="right-[11%] top-12 w-10 rotate-6" />
      <Block className="right-[18%] bottom-16 w-16 max-sm:hidden" />
      <Block className="bottom-10 left-[17%] w-12" />
      <h2 className="relative text-5xl font-medium leading-[1.05] tracking-tight sm:text-7xl">
        Tout est <span className="font-pixel tracking-normal">prêt.</span><br />Branchez votre serveur.
      </h2>
      <p className="relative mt-6 text-zinc-400">SeedBridge.jar dans plugins/, /seed pair en jeu, et l’IA agit en direct.</p>
      <a href={PLUGIN.url} download className="relative mt-8 inline-block rounded-xl bg-grass-500 px-6 py-3.5 font-semibold text-black shadow-[0_4px_0_var(--color-grass-800)] hover:bg-grass-400 active:translate-y-1 active:shadow-none">Télécharger SeedBridge.jar</a>
      <PluginTrust className="relative mx-auto mt-5 max-w-xl text-zinc-400" />
    </section>
  );
}
