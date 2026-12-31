"use client";
import { useRouter } from "next/navigation";
import cube from "@/assets/cube.webp";
import { Account } from "./Account";
import { GlowButton } from "./ui/glow-button";

const items = [
  { id: "creer", label: "Live", href: "/#creer" },
  { id: "contenu", label: "Aperçu", href: "/#contenu" },
  { id: "etapes", label: "Comment ça marche", href: "/#etapes" },
  { id: "pricing", label: "Tarifs", href: "/#pricing" },
];

export function SiteHeader({ active }: { active: string }) {
  const router = useRouter();
  return (
    <header className="absolute inset-x-0 top-2 z-20 px-6 py-3 sm:top-3 sm:px-10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 text-white [text-shadow:0_2px_4px_rgb(8_37_74/.45)]">
        <a href="/" className="mr-auto flex items-center gap-2 font-pixel text-2xl sm:text-3xl">
          <img id="seed-logo" src={cube.src} alt="SeedAI" className="size-10 sm:size-12" />
          <span>Seed<span className="text-grass-400">AI</span></span>
        </a>
        <nav aria-label="Navigation principale" className="order-last flex w-full justify-center gap-5 text-sm font-bold md:order-none md:w-auto md:gap-7">
          {items.map((i) => (
            <a key={i.id} href={i.href} aria-current={i.id === active ? "page" : undefined} className="whitespace-nowrap underline-offset-8 hover:underline aria-[current]:underline">{i.label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3 [text-shadow:none]">
          <GlowButton className="text-sm max-lg:hidden" onClick={() => router.push("/#creer")}>Tester gratuitement</GlowButton>
          <Account />
        </div>
      </div>
    </header>
  );
}
