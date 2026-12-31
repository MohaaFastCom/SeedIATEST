/** Décor voxel 3D (vue isométrique) : maison, arbres, joueurs et cochon */
type Box = [x: number, y: number, z: number, w: number, d: number, h: number, color: string];
const P = (x: number, y: number, z: number) => [x - y, (x + y) / 2 - z];

export function Voxels({ boxes, className, delay }: { boxes: Box[]; className: string; delay?: string }) {
  const all: number[][] = [];
  const shapes = boxes.map(([x, y, z, w, d, h, color], i) => {
    const X = x + w, Y = y + d, Z = z + h;
    const faces = [
      { pts: [P(x, y, Z), P(X, y, Z), P(X, Y, Z), P(x, Y, Z)], shade: "#fff", o: 0.18 },
      { pts: [P(x, Y, z), P(X, Y, z), P(X, Y, Z), P(x, Y, Z)], shade: "#000", o: 0.08 },
      { pts: [P(X, y, z), P(X, Y, z), P(X, Y, Z), P(X, y, Z)], shade: "#000", o: 0.32 },
    ];
    return faces.map((f, j) => {
      all.push(...f.pts);
      const points = f.pts.join(" ");
      return <g key={`${i}-${j}`}><polygon points={points} fill={color} /><polygon points={points} fill={f.shade} opacity={f.o} /></g>;
    });
  });
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  return <svg viewBox={box.join(" ")} className={`absolute h-auto drop-shadow-[0_8px_4px_rgb(20_70_10/.35)] ${className}`} style={{ animationDelay: delay }}>{shapes}</svg>;
}

const WOOD = "#bc9458", LOG = "#6b4a26", ROOF = "#b5482f", STONE = "#8a8a8a", GLASS = "#ffe58a";
const HOUSE: Box[] = [
  [0, 0, 0, 10, 8, 1, STONE], [0, 0, 1, 10, 8, 2.5, WOOD], [0, 0, 3.5, 10, 8, 2.5, "#c9a266"],
  [-0.2, 7.2, 0, 1, 1, 6, LOG], [9.2, 7.2, 0, 1, 1, 6, LOG], [9.2, -0.2, 0, 1, 1, 6, LOG],
  [4, 8, 0, 2, 0.2, 4, LOG], [5.3, 8.2, 2, 0.4, 0.1, 0.4, "#e8c14a"],
  [1.5, 8, 2, 1.8, 0.1, 2, GLASS], [6.8, 8, 2, 1.8, 0.1, 2, GLASS], [10, 3, 2, 0.1, 2.2, 2, GLASS],
  ...[0, 1, 2, 3, 4].map((i): Box => [-1, -1 + i, 6 + i, 12, 10 - 2 * i, 1, i % 2 ? "#a33e28" : ROOF]),
  [1.5, 2.5, 8, 1.6, 1.6, 5, STONE], [1.3, 2.3, 13, 2, 2, 0.6, "#666"],
];

const LEAF = "#3f8f24";
const TREE: Box[] = [
  [3, 3, 0, 2, 2, 6, LOG], [0, 0, 5, 8, 8, 2, LEAF], [0, 0, 7, 8, 8, 2, "#479c29"],
  [1.5, 1.5, 9, 5, 5, 2, "#4ba32c"], [2.5, 2.5, 11, 3, 3, 1.5, "#5cb838"],
];

const player = (shirt: string, hair: string): Box[] => {
  const skin = "#d9a47a", jean = "#3b4a96";
  return [
    [0, 1, 6.5, 1, 1.6, 1.5, shirt], [0, 1, 4, 1, 1.6, 2.5, skin],
    [1, 1, 0, 1.45, 1.6, 4, jean], [2.55, 1, 0, 1.45, 1.6, 4, jean], [1, 1, 4, 3, 1.6, 4, shirt],
    [4, 1, 4, 1, 1.6, 2.5, skin], [4, 1, 6.5, 1, 1.6, 1.5, shirt],
    [1, 0.4, 8, 3, 3, 2.4, skin], [1, 0.4, 10.4, 3, 3, 0.8, hair],
    [1.4, 3.4, 9.2, 0.6, 0.05, 0.6, "#24395c"], [3, 3.4, 9.2, 0.6, 0.05, 0.6, "#24395c"],
  ];
};

const PINK = "#f0a5a2";
const PIG: Box[] = [
  [0, 0, 0, 1, 1, 1.5, PINK], [2, 0, 0, 1, 1, 1.5, PINK], [0, 4, 0, 1, 1, 1.5, PINK], [2, 4, 0, 1, 1, 1.5, PINK],
  [0, 0, 1.5, 3, 5, 2.5, PINK], [-0.2, 4.5, 2.5, 3.4, 2.5, 3, PINK], [0.8, 7, 3, 1.4, 0.5, 1, "#d87f7f"],
  [0.2, 7, 4.4, 0.6, 0.05, 0.6, "#222"], [2.2, 7, 4.4, 0.6, 0.05, 0.6, "#222"],
];

export function HeroScene() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-56">
      <Voxels boxes={TREE} className="bottom-20 left-[1%] w-16 sm:w-28" />
      <Voxels boxes={HOUSE} className="bottom-6 left-[6%] w-32 sm:w-64" />
      <Voxels boxes={TREE} className="bottom-20 right-[13%] w-20 max-md:hidden" />
      <Voxels boxes={TREE} className="bottom-6 right-[2%] w-20 sm:w-40" />
      <Voxels boxes={player("#1fa7a7", "#4a2f1b")} className="saute bottom-6 left-[40%] w-9 sm:left-[28%] sm:w-14" />
      <Voxels boxes={player("#6aaa3a", "#c86a28")} className="marche bottom-3 left-[50%] w-9 sm:left-[36%] sm:w-14" />
      <Voxels boxes={player("#c0392b", "#222")} className="saute bottom-10 right-[24%] w-9 sm:w-14" delay="-.7s" />
      <Voxels boxes={PIG} className="marche bottom-4 right-[34%] w-12 max-sm:hidden sm:w-20" delay="-3s" />
    </div>
  );
}
