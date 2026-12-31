/** Décor pixel art : maison, arbres et joueurs posés sur l'herbe */
type R = [x: number, y: number, w: number, h: number, c: string];
const px = (list: R[]) => list.map(([x, y, width, height, fill], i) => <rect key={i} {...{ x, y, width, height, fill }} />);

const HOUSE: R[] = [
  [110, 8, 16, 30, "#7d7d7d"], [106, 4, 24, 8, "#5f5f5f"],
  [50, 10, 50, 12, "#b5482f"], [34, 22, 82, 12, "#a33e28"], [18, 34, 114, 12, "#b5482f"], [4, 46, 142, 12, "#8c3321"],
  [16, 58, 118, 62, "#bc9458"], [16, 72, 118, 3, "#9c7740"], [16, 88, 118, 3, "#9c7740"], [16, 104, 118, 3, "#9c7740"],
  [16, 58, 10, 62, "#5c4326"], [124, 58, 10, 62, "#5c4326"], [16, 112, 118, 8, "#777"],
  [62, 76, 26, 44, "#6b4a26"], [66, 80, 18, 14, "#8fd3fb"], [80, 98, 4, 4, "#e8c14a"],
  [32, 74, 22, 22, "#5c4326"], [35, 77, 16, 16, "#ffe58a"], [42, 77, 2, 16, "#5c4326"],
  [96, 74, 22, 22, "#5c4326"], [99, 77, 16, 16, "#ffe58a"], [106, 77, 2, 16, "#5c4326"],
];

const TREE: R[] = [
  [34, 62, 16, 58, "#6b4a26"], [34, 62, 5, 58, "#553a1d"],
  [10, 28, 64, 40, "#3f8f24"], [22, 8, 40, 24, "#4ba32c"], [18, 40, 12, 12, "#357a1e"], [52, 30, 10, 10, "#5cb838"], [34, 14, 10, 10, "#5cb838"],
];

function Player({ shirt, hair, className, delay = "0s" }: { shirt: string; hair: string; className: string; delay?: string }) {
  return (
    <svg viewBox="0 0 24 48" shapeRendering="crispEdges" className={`absolute h-12 w-6 sm:h-16 sm:w-8 ${className}`} style={{ animationDelay: delay }}>
      {px([
        [4, 0, 16, 16, "#d9a47a"], [4, 0, 16, 5, hair], [7, 8, 3, 3, "#24395c"], [14, 8, 3, 3, "#24395c"],
        [6, 16, 12, 18, shirt], [1, 16, 5, 7, shirt], [18, 16, 5, 7, shirt], [1, 23, 5, 11, "#d9a47a"], [18, 23, 5, 11, "#d9a47a"],
        [6, 34, 5, 14, "#34417a"], [13, 34, 5, 14, "#34417a"],
      ])}
    </svg>
  );
}

export function HeroScene() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-6 h-40">
      <svg viewBox="0 0 150 120" shapeRendering="crispEdges" className="absolute bottom-3 left-[5%] w-28 sm:w-52">{px(HOUSE)}</svg>
      <svg viewBox="0 0 84 120" shapeRendering="crispEdges" className="absolute bottom-4 right-[4%] w-16 sm:w-32">{px(TREE)}</svg>
      <svg viewBox="0 0 84 120" shapeRendering="crispEdges" className="absolute bottom-10 right-[15%] w-20 max-md:hidden">{px(TREE)}</svg>
      <Player shirt="#1fa7a7" hair="#4a2f1b" className="saute bottom-2 left-[37%] sm:left-[23%]" />
      <Player shirt="#6aaa3a" hair="#c86a28" className="marche bottom-0 left-[46%] sm:left-[32%]" />
      <Player shirt="#c0392b" hair="#222" className="saute bottom-3 right-[24%]" delay="-.7s" />
    </div>
  );
}
