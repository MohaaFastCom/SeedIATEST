const HEIGHTS = [5,5,4,4,3,3,2,2,2,1,1,2,1,1,1,2,2,1,2,2,3,3,4,4,5,5];

/** Lignes et pixels qui tombent, comme des graines */
export function Rain() {
  return (
    <div aria-hidden className="grid-bg pointer-events-none absolute inset-0 overflow-hidden">
      {[8, 19, 31, 68, 79, 91].map((x, i) => (
        <span key={x} className="drop" style={{ left: `${x}%`, animationDuration: `${7 + (i % 3) * 2}s`, animationDelay: `${i * 1.3}s` }} />
      ))}
    </div>
  );
}

export function Terrain() {
  return (
    <div aria-hidden className="flex items-end opacity-70">
      {HEIGHTS.map((h, i) => (
        <div key={i} className="flex-1 border-t-[10px] border-grass-500 bg-gradient-to-b from-[#4a3220] to-[#050a06]" style={{ height: h * 28 }} />
      ))}
    </div>
  );
}
