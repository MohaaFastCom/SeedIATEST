"use client";
import { useRouter } from "next/navigation";
import cube from "@/assets/cube.webp";
import { Account } from "./Account";
import { GlowButton } from "./ui/glow-button";
import Nav from "./ui/liquid-glass-navigation";

const icon = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d={d} /></svg>;
const items = [
  { id: "creer", label: "Créer", href: "/#creer", icon: icon("M12 5v14M5 12h14") },
  { id: "contenu", label: "Dans le zip", href: "/#contenu", icon: icon("M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10") },
  { id: "etapes", label: "Comment ça marche", href: "/#etapes", icon: icon("M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01") },
  { id: "pricing", label: "Tarifs", href: "/#pricing", icon: icon("M3 12l9-9h9v9l-9 9zM16 8h.01") },
  { id: "pack", label: "Dashboard", href: "/pack", icon: icon("M12 4v11m-5-4l5 5 5-5M5 20h14") },
];

export function SiteHeader({ active }: { active: string }) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-center px-2">
      <div className="flex max-w-full items-center gap-2 rounded-[22px] border border-white/15 bg-[#0b120c]/75 pl-3 pr-2 shadow-xl backdrop-blur-md md:gap-5">
        <a href="/" className="flex items-center gap-2 font-pixel text-2xl">
          <img id="seed-logo" src={cube.src} alt="SeedAI" className="size-10" />
          <span className="hidden sm:inline">Seed<span className="text-grass-400">AI</span></span>
        </a>
        <Nav items={items} activeId={active} onNavigate={(i, e) => { e.preventDefault(); router.push(i.href); }} />
        <GlowButton className="text-sm max-md:hidden" onClick={() => router.push("/#creer")}>Tester gratuitement</GlowButton>
        <Account />
      </div>
    </header>
  );
}
