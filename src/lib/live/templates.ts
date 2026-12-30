import type { Action } from "./contract";

type Build = Extract<Action, { type: "build_custom" }>;
type Part = Build["parts"][number];
type Block = Part["block"];
type Template = Extract<Action, { type: "build_template" }>;
type Theme = Record<"floor" | "alt" | "accent" | "wall" | "pillar" | "roof" | "light", Block>;

const THEMES: Record<Template["theme"], Theme> = {
  quartz: { floor: "SMOOTH_QUARTZ", alt: "QUARTZ_BRICKS", accent: "PRISMARINE_BRICKS", wall: "QUARTZ_BRICKS", pillar: "QUARTZ_PILLAR", roof: "DARK_PRISMARINE", light: "SEA_LANTERN" },
  medieval: { floor: "STONE_BRICKS", alt: "POLISHED_ANDESITE", accent: "MOSSY_STONE_BRICKS", wall: "STONE_BRICKS", pillar: "SPRUCE_LOG", roof: "DARK_OAK_PLANKS", light: "GLOWSTONE" },
  dark: { floor: "POLISHED_DEEPSLATE", alt: "DEEPSLATE_TILES", accent: "PURPLE_CONCRETE", wall: "DEEPSLATE_BRICKS", pillar: "DEEPSLATE_TILES", roof: "BLACK_CONCRETE", light: "SEA_LANTERN" },
  desert: { floor: "SANDSTONE", alt: "SMOOTH_SANDSTONE", accent: "BRICKS", wall: "SMOOTH_SANDSTONE", pillar: "STRIPPED_OAK_LOG", roof: "BRICKS", light: "GLOWSTONE" },
};

const ACCENTS: Block[] = ["PRISMARINE_BRICKS", "BRICKS", "CHISELED_STONE_BRICKS", "PURPLE_CONCRETE", "LIME_CONCRETE", "YELLOW_CONCRETE", "RED_CONCRETE", "BLUE_CONCRETE"];

export function expand({ template, theme, size, extra, palette, center, roof, floor }: Template): Build {
  const pick = <V,>(list: readonly V[]) => list[Math.floor(Math.random() * list.length)];
  const between = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
  const t: Theme = { ...THEMES[theme], accent: pick([THEMES[theme].accent, ...ACCENTS]), roof: pick([THEMES[theme].roof, THEMES[theme].accent]) };
  (["floor", "alt", "accent", "wall", "pillar", "roof", "light"] as const).forEach((k, i) => { if (palette[i] && palette[i] !== "AIR") t[k] = palette[i]; });
  const parts: Part[] = [];
  const add = (shape: Part["shape"], block: Block, x: number, y: number, z: number, w = 1, h = 1, d = 1) => { parts.push({ shape, block, x, y, z, w, h, d }); };
  const wanted = template === "house" ? Math.min(Math.max(size, 9), 17) : Math.min(Math.max(size, 25), 41);
  const n = wanted % 2 ? wanted : wanted - 1;
  const c = (n - 1) / 2;
  const circle = (shape: "ring" | "cylinder", block: Block, r: number, y: number, h = 1, cx = c, cz = c) => add(shape, block, cx - r, y, cz - r, 2 * r + 1, h, 2 * r + 1);
  const pyramid = (x: number, y: number, z: number, w: number) => { for (let k = 0; w - 2 * k > 0; k++) add("walls", t.roof, x + k, y + k, z + k, w - 2 * k, 1, w - 2 * k); };
  const around = (radius: number, k: number, count = 8) => [Math.round(c + radius * Math.cos(((k + 0.5) * 2 * Math.PI) / count)), Math.round(c + radius * Math.sin(((k + 0.5) * 2 * Math.PI) / count))];

  if (template === "lobby") {
    add("box", "AIR", 0, 1, 0, n, 12, n);
    circle("cylinder", t.floor, c, 0);
    for (const r of [c, c - between(3, 5)]) circle("ring", t.accent, r, 0);
    const pattern = floor === "auto" ? pick(["rings", "rays", "checker"] as const) : floor;
    if (pattern === "rings") for (let r = c - 1; r > 6; r -= between(2, 4)) circle("ring", t.alt, r, 0);
    else if (pattern === "rays") { const rays = pick([8, 12]); for (let k = 0; k < rays; k++) for (let r = 6; r < c; r++) { const [x, z] = around(r, k, rays); add("box", t.alt, x, 0, z); } }
    else for (let x = 2; x < n - 2; x += 4) for (let z = 2; z < n - 2; z += 4) if (Math.hypot(x - c, z - c) < c - 2) add("box", t.alt, x, 0, z, 2, 1, 2);
    add("box", t.alt, c - 1, 0, 0, 3, 1, n);
    add("box", t.alt, 0, 0, c - 1, n, 1, 3);
    circle("cylinder", t.alt, 5, 0);
    circle("ring", t.accent, 6, 0);
    const middle = center === "auto" ? pick(["fountain", "monument", "tree", "crystal"] as const) : center;
    if (middle === "fountain") {
      circle("cylinder", "LIGHT_BLUE_STAINED_GLASS", 3, 0); circle("ring", t.wall, 4, 1);
      add("box", t.pillar, c, 1, c, 1, 4, 1); circle("cylinder", t.accent, 1, 4); add("box", t.light, c, 5, c);
    } else if (middle === "monument") {
      circle("cylinder", t.accent, 3, 1); circle("cylinder", t.wall, 2, 2); add("box", t.pillar, c - 1, 3, c - 1, 3, between(3, 5), 3);
      add("box", t.light, c, 8, c); add("box", "END_ROD", c, 9, c, 1, 2, 1);
    } else if (middle === "tree") {
      circle("cylinder", "GRASS_BLOCK", 4, 1); add("box", "OAK_LOG", c - 1, 2, c - 1, 3, 6, 3);
      [5, 4, 2].forEach((r, i) => circle("cylinder", "MOSS_BLOCK", r, 7 + i));
    } else {
      circle("cylinder", t.accent, 3, 1);
      [1, 2, 3, 2, 1].forEach((r, i) => circle("cylinder", "LIGHT_BLUE_STAINED_GLASS", r, 3 + i));
      add("box", t.light, c, 5, c);
    }
    circle("ring", t.wall, c, 1);
    for (const e of [0, n - 2]) { add("box", "AIR", c - 3, 1, e, 7, 1, 2); add("box", "AIR", e, 1, c - 3, 2, 1, 7); }
    for (const e of [1, n - 2]) {
      for (const o of [-3, 3]) { add("box", t.pillar, c + o, 1, e, 1, 5, 1); add("box", t.pillar, e, 1, c + o, 1, 5, 1); }
      add("box", t.accent, c - 3, 6, e, 7); add("box", t.accent, e, 6, c - 3, 1, 1, 7);
      add("box", t.light, c, 6, e); add("box", t.light, e, 6, c);
      add("box", t.roof, c - 2, 7, e, 5); add("box", t.roof, e, 7, c - 2, 1, 1, 5);
    }
    const count = pick([4, 8, 12]);
    const height = between(5, 8);
    for (let k = 0; k < count; k++) {
      const [x, z] = around(c - 3, k, count);
      add("box", t.accent, x - 1, 1, z - 1, 3, 1, 3);
      add("box", t.pillar, x, 2, z, 1, height - 1, 1);
      add("box", t.light, x, height + 1, z);
    }
    const top = roof === "auto" ? pick(["halo", "dome", "open"] as const) : roof;
    if (top === "halo") { circle("ring", t.roof, c - 3, height + 2); circle("ring", t.accent, c - 4, height + 2); }
    if (top === "dome") for (let k = 0; k < 5; k++) circle("ring", k % 2 ? t.accent : t.roof, c - 3 - 2 * k, height + 2 + k);
    const o = Math.round(c * (0.36 + Math.random() * 0.08));
    for (const x of [c - o, c + o]) for (const z of [c - o, c + o]) {
      circle("cylinder", "GRASS_BLOCK", 2, 0, 1, x, z);
      add("box", "OAK_LOG", x, 1, z, 1, 4, 1);
      circle("cylinder", "MOSS_BLOCK", 2, 4, 1, x, z);
      circle("cylinder", "MOSS_BLOCK", 1, 5, 1, x, z);
    }
  } else if (template === "arena") {
    add("box", "AIR", 0, 1, 0, n, 10, n);
    circle("cylinder", t.floor, c, 0);
    for (const r of [c - 5, Math.round(c / 2), 3]) circle("ring", t.accent, r, 0);
    const tiers = between(3, 4);
    for (let i = 0; i < tiers; i++) circle("ring", i % 2 ? t.alt : t.wall, c - i, 1, tiers + 1 - i);
    for (const e of [0, n - 5]) { add("box", "AIR", c - 1, 1, e, 3, 3, 5); add("box", "AIR", e, 1, c - 1, 5, 3, 3); }
    for (let k = 0; k < 8; k++) { const [x, z] = around(c, k); add("box", t.light, x, 6, z); add("box", "END_ROD", x, 7, z); }
    const o = between(3, Math.round(c * 0.4));
    const cw = between(1, 3), ch = between(2, 4);
    for (const x of [c - o, c + o]) for (const z of [c - o, c + o]) add("box", t.pillar, x, 1, z, cw, ch, cw);
    add("box", t.light, c, 0, c);
  } else if (template === "house") {
    add("box", "AIR", 0, 1, 0, n + 2, 16, n + 2);
    add("box", t.floor, 1, 0, 1, n, 1, n);
    add("box", t.alt, 2, 0, 2, n - 2, 1, n - 2);
    const hv = between(4, 6);
    add("walls", t.wall, 1, 1, 1, n, hv, n);
    for (const x of [1, n]) for (const z of [1, n]) add("box", t.pillar, x, 1, z, 1, hv, 1);
    for (const e of [1, n]) for (const p of [3, n - 3]) { add("box", "GLASS", p, 2, e, 2, 2, 1); add("box", "GLASS", e, 2, p, 1, 2, 2); }
    add("box", "AIR", c + 1, 1, 1, 1, 2, 1);
    add("box", t.accent, c + 1, 3, 1);
    add("box", t.accent, c + 1, 0, 0);
    pyramid(0, hv, 0, n + 2);
    add("box", "BRICKS", n - 2, hv + 1, n - 2, 1, 5, 1);
    add("box", "LANTERN", 2, 1, 2);
    add("box", "LANTERN", n - 1, 1, n - 1);
  } else {
    add("box", "AIR", 0, 1, 0, n, 12, n);
    add("box", t.floor, 0, 0, 0, n, 1, n);
    add("walls", t.wall, 2, 1, 2, n - 4, 6, n - 4);
    for (let i = 2; i < n - 2; i += 2) for (const [x, z] of [[i, 2], [i, n - 3], [2, i], [n - 3, i]]) add("box", t.wall, x, 7, z);
    const th = between(9, 12), kh = between(8, 11);
    for (const x of [0, n - 7]) for (const z of [0, n - 7]) {
      add("ring", t.wall, x, 1, z, 7, th, 7);
      add("cylinder", t.accent, x, th + 1, z, 7, 1, 7);
      add("cylinder", t.roof, x + 1, th + 2, z + 1, 5, 2, 5);
      add("cylinder", t.roof, x + 2, th + 4, z + 2, 3, 2, 3);
      add("box", t.roof, x + 3, th + 6, z + 3, 1, 2, 1);
      add("box", t.light, x + 3, th + 8, z + 3);
    }
    add("box", t.alt, c - 2, 0, 0, 5, 1, c);
    add("box", "AIR", c - 2, 1, 2, 5, 4, 1);
    add("box", t.accent, c - 2, 5, 2, 5);
    add("walls", t.wall, c - 5, 1, c - 5, 11, kh, 11);
    for (const x of [c - 5, c + 5]) for (const z of [c - 5, c + 5]) add("box", t.pillar, x, 1, z, 1, kh, 1);
    add("box", "AIR", c - 1, 1, c - 5, 3, 3, 1);
    for (const e of [c - 5, c + 5]) for (const p of [c - 3, c + 3]) { add("box", "GLASS", p, 6, e, 1, 2, 1); add("box", "GLASS", e, 6, p, 1, 2, 1); }
    pyramid(c - 6, kh + 1, c - 6, 13);
    add("box", t.pillar, c, kh + 8, c, 1, 3, 1);
    add("box", "RED_CONCRETE", c + 1, kh + 9, c, 2, 2, 1);
  }
  parts.push(...extra);
  return { type: "build_custom", name: `${template} ${theme}`, parts };
}
