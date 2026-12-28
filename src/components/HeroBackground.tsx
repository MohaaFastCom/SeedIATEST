const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")`;

// Deux bandes floues en diagonale, avec du grain.
export function HeroBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="none" fill="none" className="h-full w-full blur-3xl">
        <path d="M400-120C660 260 1040 340 1600 120" stroke="#4fae32" strokeWidth="190" opacity=".5" />
        <path d="M-160 450C280 500 660 700 860 1060" stroke="#4fae32" strokeWidth="190" opacity=".5" />
      </svg>
      <div className="absolute inset-0 opacity-20 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#050a06]" />
    </div>
  );
}
