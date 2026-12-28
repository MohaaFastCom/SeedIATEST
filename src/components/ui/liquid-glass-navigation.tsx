"use client";
import { useCallback, useEffect, useRef, type MouseEvent, type ReactNode } from "react";

export type SpotlightItem = { id: string; label: string; href: string; icon: ReactNode };
type Props = { items: SpotlightItem[]; activeId?: string; accent?: string; beam?: string; onNavigate?: (i: SpotlightItem, e: MouseEvent<HTMLAnchorElement>) => void };

export default function LiquidGlassSpotlightNavigation({ items, activeId, accent = "#8ee53f", beam = "#fff", onNavigate }: Props) {
  const nav = useRef<HTMLElement>(null);
  const move = (x: number) => nav.current?.style.setProperty("--x", `${x}px`);
  const rest = useCallback(() => {
    const a = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (a) move(a.offsetLeft + a.offsetWidth / 2);
  }, []);
  useEffect(rest, [activeId, rest]);
  return (
    <nav ref={nav} aria-label="Navigation principale" onPointerLeave={rest}
      onPointerMove={(e) => move(e.clientX - e.currentTarget.getBoundingClientRect().left)}
      className="relative mx-auto flex w-fit gap-1 overflow-hidden rounded-[22px] border border-white/15 bg-white/5 p-1.5 shadow-xl backdrop-blur-md">
      <span aria-hidden className="pointer-events-none absolute top-0 h-full w-40 -translate-x-1/2 opacity-20 transition-[left] duration-200"
        style={{ left: "var(--x, 50%)", background: `conic-gradient(from 148deg at 50% 0, transparent, ${beam} 22deg 42deg, transparent 64deg)` }} />
      <span aria-hidden className="absolute top-0 h-[3px] w-9 -translate-x-1/2 rounded-b transition-[left] duration-200"
        style={{ left: "var(--x, 50%)", background: beam, boxShadow: `0 0 14px 2px ${beam}` }} />
      {items.map((i) => (
        <a key={i.id} href={i.href} aria-label={i.label} aria-current={i.id === activeId ? "page" : undefined}
          onClick={(e) => { if (!e.ctrlKey && !e.metaKey) onNavigate?.(i, e); }}
          onFocus={(e) => move(e.currentTarget.offsetLeft + e.currentTarget.offsetWidth / 2)}
          className="relative flex h-10 items-center gap-2 rounded-2xl px-3 text-sm font-semibold text-zinc-300 hover:text-white aria-[current]:bg-white/10 aria-[current]:text-white"
          style={i.id === activeId ? { boxShadow: `inset 0 1px 1px ${accent}, inset 0 -7px 10px -7px ${accent}` } : undefined}>
          {i.icon}<span className="hidden lg:inline">{i.label}</span>
        </a>
      ))}
    </nav>
  );
}
