import cube from "@/assets/cube.webp";

const LEAF = ["#1c4a12", "#2a6b1a", "#3a8722", "#12300c"], WOOD = ["#5a3a18", "#7a5020", "#42290f"],
  DIRT = ["#4a3216", "#63431f", "#35230f"], GRASS = ["#4fa322", "#6fd02f", "#3a7d19"],
  STONE = ["#3d4a38", "#515f48", "#2b3528"], DARK = ["#0d0914", "#1a1228", "#07050c"],
  PORTAL = ["#7a2fd6", "#9c4dff", "#5b1fa8", "#b46bff"], FIRE = ["#ffb52e", "#ffd86b", "#f08a18"], CLOUD = ["#3b4a43", "#46564e"];

// Un bloc texturé, pixel par pixel. Le bruit est fixe : même rendu côté serveur et navigateur.
function tex(x: number, y: number, w: number, h: number, c: string[], s = 2) {
  const out = [];
  for (let j = 0; j < h; j += s)
    for (let i = 0; i < w; i += s)
      out.push(<rect key={`${x + i}-${y + j}-${c[0]}`} x={x + i} y={y + j} width={Math.min(s, w - i)} height={Math.min(s, h - j)}
        fill={c[(((x + i) * 7919 + (y + j) * 104729) >>> 1) % 97 % c.length]} />);
  return out;
}
const block = (x: number, y: number, w: number, h: number) => <>{tex(x, y, w, h, DIRT)}{tex(x, y, w, 3, GRASS, 1)}</>;
const lantern = (x: number, y: number) => <g style={{ filter: "drop-shadow(0 0 3px #ffa51f)" }}>{tex(x, y, 4, 5, FIRE, 1)}{tex(x, y - 1, 4, 1, DARK)}</g>;

export function FinalCta() {
  const scene = "pointer-events-none absolute bottom-0 h-full max-sm:h-1/2 [shape-rendering:crispEdges]";
  return (
    <section className="relative isolate flex min-h-[32rem] items-center justify-center overflow-hidden px-4 py-16 text-center"
      style={{ background: "radial-gradient(ellipse at 50% 90%, #17481a, #07180c 55%, #040b06)" }}>
      <svg aria-hidden viewBox="0 0 52 74" preserveAspectRatio="xMinYMax meet" className={`${scene} left-0 -z-10 max-w-[30%]`}>
        {tex(40, 8, 8, 4, CLOUD)}{tex(36, 12, 16, 4, CLOUD)}
        {tex(6, 26, 9, 24, WOOD)}{tex(0, 0, 22, 30, LEAF)}{tex(18, 10, 18, 18, LEAF)}
        {block(0, 47, 15, 27)}{block(15, 50, 11, 24)}{block(21, 60, 18, 14)}
      </svg>
      <svg aria-hidden viewBox="0 0 66 74" preserveAspectRatio="xMaxYMax meet" className={`${scene} right-0 -z-10 max-w-[34%]`}>
        {tex(4, 12, 10, 4, CLOUD)}{tex(0, 16, 22, 4, CLOUD)}
        {tex(36, 24, 30, 40, STONE)}{tex(24, 36, 14, 12, STONE)}{tex(22, 48, 12, 5, DIRT)}{tex(22, 34, 16, 3, GRASS, 1)}
        {tex(34, 18, 16, 8, STONE)}{tex(48, 6, 12, 20, STONE)}{[48, 53, 58].map((x) => <g key={x}>{tex(x, 2, 2, 4, STONE)}</g>)}
        {tex(51, 11, 2, 3, FIRE, 1)}{tex(56, 11, 2, 3, FIRE, 1)}
        {tex(42, 34, 22, 30, DARK)}<g style={{ filter: "drop-shadow(0 0 4px #9c4dff)" }}>{tex(46, 39, 14, 25, PORTAL)}</g>
        {tex(34, 64, 32, 4, STONE)}{tex(28, 68, 38, 3, STONE)}{block(20, 70, 46, 4)}{lantern(36, 59)}{lantern(61, 55)}
        {tex(6, 48, 5, 6, LEAF, 1)}{block(2, 54, 14, 4)}{tex(5, 58, 8, 4, STONE)}{tex(7, 62, 4, 3, STONE)}
      </svg>
      <svg aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-9 w-full [shape-rendering:crispEdges]">
        <defs><pattern id="tufts" width="96" height="36" patternUnits="userSpaceOnUse">
          {[14, 24, 10, 6, 18, 8, 28, 12].map((h, i) => <rect key={i} x={i * 12} y={30 - h} width="7" height={h} fill={GRASS[i % 3]} opacity=".7" />)}
          <rect y="28" width="96" height="8" fill="#3a7d19" />
        </pattern></defs>
        <rect width="100%" height="100%" fill="url(#tufts)" />
      </svg>

      <div className="relative">
        <p className="flex items-center justify-center gap-3 font-pixel text-4xl font-bold sm:text-5xl">
          <img src={cube.src} alt="" className="size-20 mix-blend-lighten" />
          <span>Seed<span className="text-grass-400">AI</span></span>
        </p>
        <h2 className="mt-6 font-pixel text-4xl font-bold leading-tight [text-shadow:0_4px_0_#000] sm:text-6xl">
          Tout est prêt.<br /><span className="text-grass-400">Lancez votre serveur.</span>
        </h2>
        <a href="#creer" className="mt-8 inline-flex items-center gap-3 rounded-lg bg-grass-400 px-10 py-4 font-pixel text-2xl font-bold text-black shadow-[0_6px_0_var(--color-grass-800),0_0_32px_#62c92a80] hover:brightness-110 active:translate-y-1">
          <svg aria-hidden width="18" height="20" viewBox="0 0 18 20"><path d="M2 2l14 8-14 8z" fill="none" stroke="currentColor" strokeWidth="4" /></svg>
          Créer mon serveur
        </a>
      </div>
    </section>
  );
}
