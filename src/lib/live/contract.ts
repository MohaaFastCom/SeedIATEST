import { z } from "zod";
export const MAX_BLOCKS = 50_000;
export const MATERIALS = ["STONE", "STONE_BRICKS", "OAK_PLANKS", "SPRUCE_PLANKS", "GLASS", "SANDSTONE", "QUARTZ_BLOCK", "DEEPSLATE_BRICKS"] as const;
const PERMS = ["essentials.home", "essentials.sethome", "essentials.spawn", "essentials.tpa", "essentials.msg", "essentials.warp", "essentials.back", "essentials.kit"] as const;
const size = (min: number) => z.int().min(min).max(64);
export const BLOCKS = ['AIR', 'STONE', 'SMOOTH_STONE', 'STONE_BRICKS', 'MOSSY_STONE_BRICKS', 'CRACKED_STONE_BRICKS', 'CHISELED_STONE_BRICKS', 'POLISHED_ANDESITE', 'POLISHED_DEEPSLATE', 'DEEPSLATE_BRICKS', 'DEEPSLATE_TILES', 'BRICKS', 'OAK_PLANKS', 'SPRUCE_PLANKS', 'DARK_OAK_PLANKS', 'OAK_LOG', 'SPRUCE_LOG', 'STRIPPED_OAK_LOG', 'QUARTZ_BLOCK', 'QUARTZ_PILLAR', 'QUARTZ_BRICKS', 'SMOOTH_QUARTZ', 'SANDSTONE', 'SMOOTH_SANDSTONE', 'PRISMARINE_BRICKS', 'DARK_PRISMARINE', 'GLASS', 'LIGHT_BLUE_STAINED_GLASS', 'LIME_STAINED_GLASS', 'WHITE_CONCRETE', 'BLACK_CONCRETE', 'GRAY_CONCRETE', 'LIME_CONCRETE', 'GREEN_CONCRETE', 'RED_CONCRETE', 'BLUE_CONCRETE', 'YELLOW_CONCRETE', 'PURPLE_CONCRETE', 'GRASS_BLOCK', 'MOSS_BLOCK', 'SEA_LANTERN', 'GLOWSTONE', 'LANTERN', 'END_ROD', 'STONE_BRICK_SLAB', 'SMOOTH_STONE_SLAB', 'OAK_SLAB'] as const;
const coord = z.int().min(0).max(63);
const part = z.strictObject({ shape: z.enum(["box", "hollow", "walls", "cylinder", "ring"]), block: z.enum(BLOCKS), x: coord, y: coord, z: coord, w: size(1), h: size(1), d: size(1) });
const lines = (max: number, length: number) => z.array(z.string().max(length)).max(max);
const effect = z.strictObject({ kind: z.enum(["message", "title", "give", "effect", "coins", "heal", "spawn"]), value: z.string().max(120), amount: z.int().min(0).max(100000) });
const button = z.strictObject({ label: z.string().min(1).max(48), icon: z.string().max(40), cost: z.int().min(0).max(100000), cooldown: z.int().min(0).max(604800), effects: z.array(effect).min(1).max(10) });
const element = z.strictObject({ trigger: z.enum(["npc", "item", "join", "command"]), name: z.string().min(1).max(48), icon: z.string().max(40), buttons: z.array(button).min(1).max(27) });
const game = z.strictObject({ mode: z.enum(["parkour", "tntrun", "spleef", "bedwars", "duel"]), name: z.string().min(1).max(32), description: z.string().max(60), block: z.enum(BLOCKS), size: z.int().min(8).max(30) });
const names = z.array(z.string().min(1).max(48)).max(8).optional();
export const SOFTWARE = ["paper", "spigot", "bukkit", "purpur", "custom"] as const;
export const MC_VERSIONS = ["1.8.8", "1.8.9", "1.16.5", "1.19.4", "1.20.4", "1.21", "1.21.4", "1.21.8", "1.21.11"] as const;
export function profileFor(software: (typeof SOFTWARE)[number], mcVersion: string) {
  if (mcVersion.startsWith("1.8")) return { id: "legacy_1_8_java8", ready: false, status: "Profil 1.8 / Java 8 : adaptateur pas encore livré" } as const;
  if ((software === "paper" || software === "purpur") && /^1\.21(\.|$)/.test(mcVersion)) return { id: "stable_paper_21", ready: true, status: "Stable : SeedBridge Paper / Purpur 1.21" } as const;
  return { id: "adapter_spigot_bukkit", ready: false, status: "Spigot, Bukkit, custom et versions avant 1.21 : adaptateur pas encore livré" } as const;
}
/** Le scoreboard vise la partie BedWars seulement si le hub n'est pas demandé. */
export function sidebarScope(prompt: string): "hub" | "bedwars" {
  const t = prompt.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  return /bed ?wars/.test(t) && (!/\b(hub|lobby)\b/.test(t) || /pas (dans|au|sur) (le )?(hub|lobby)/.test(t)) ? "bedwars" : "hub";
}
export const actionSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.enum(["spawn_structure"]), structure: z.enum(["house", "tower", "wall", "platform", "arena"]), material: z.enum(MATERIALS), width: size(3), height: size(1), depth: size(3) }),
  z.strictObject({ type: z.enum(["set_gamerule"]), rule: z.enum(["keepInventory", "doDaylightCycle", "doWeatherCycle", "mobGriefing", "doMobSpawning", "fallDamage", "randomTickSpeed"]), value: z.union([z.boolean(), z.int().min(0).max(100)]) }),
  z.strictObject({ type: z.enum(["configure_luckperms_group"]), group: z.string().regex(/^[a-z0-9_]{1,24}$/, "Nom de groupe invalide"), prefix: z.string().regex(/^[\p{L}\p{N} \[\]&+*_-]{0,24}$/u, "Préfixe invalide"), permissions: z.array(z.enum(PERMS)).max(8) }),
  z.strictObject({ type: z.enum(["send_title"]), title: z.string().min(1).max(40), subtitle: z.string().max(60) }),
  z.strictObject({ type: z.enum(["build_custom"]), name: z.string().max(40), parts: z.array(part).min(1).max(400) }),
  z.strictObject({ type: z.enum(["build_template"]), template: z.enum(["lobby", "arena", "house", "castle"]), theme: z.enum(["quartz", "medieval", "dark", "desert"]), size: z.int().min(9).max(41), palette: z.array(z.enum(BLOCKS)).max(7), center: z.enum(["auto", "fountain", "monument", "tree", "crystal"]), roof: z.enum(["auto", "halo", "dome", "open"]), floor: z.enum(["auto", "rings", "rays", "checker"]), extra: z.array(part).max(40) }),
  z.strictObject({ type: z.enum(["create_game_menu"]), title: z.string().min(1).max(32), itemName: z.string().min(1).max(32), games: z.array(game).min(1).max(7), rules: z.array(z.string().max(60)).max(8).optional() }),
  z.strictObject({ type: z.enum(["set_sidebar"]), title: z.string().max(32).optional(), lines: lines(15, 64).min(1).optional(), scope: z.enum(["hub", "bedwars"]).optional() }),
  z.strictObject({ type: z.enum(["set_tablist"]), header: lines(4, 64).optional(), footer: lines(4, 64).optional(), nameFormat: z.string().max(48).optional() }),
  z.strictObject({ type: z.enum(["patch_menu"]), title: z.string().min(1).max(32).optional(), itemName: z.string().min(1).max(32).optional(), rules: z.array(z.string().max(60)).max(8).optional(), add: z.array(game).max(7).optional(), update: z.array(z.strictObject({ target: z.string().min(1).max(48), name: game.shape.name.optional(), description: game.shape.description.optional(), block: game.shape.block.optional(), size: game.shape.size.optional() })).max(7).optional(), remove: names }),
  z.strictObject({ type: z.enum(["patch_system"]), coinsPerKill: z.int().min(0).max(1000).optional(), coinsPerMob: z.int().min(0).max(100).optional(), upsert: z.array(element).max(8).optional(), remove: names }),
  z.strictObject({ type: z.enum(["create_system"]), name: z.string().max(48), coinsPerKill: z.int().min(0).max(1000), coinsPerMob: z.int().min(0).max(100), elements: z.array(element).min(1).max(8) }),
  // Mort -> spectateur + décompte -> réapparition ; 0 = immédiat
  z.strictObject({ type: z.enum(["game_rule"]), mode: z.enum(["bedwars", "duel"]), respawnSeconds: z.int().min(0).max(30) }),
  z.strictObject({ type: z.enum(["undo_last"]), revision: z.string().max(64).optional() }),
]).superRefine((a, ctx) => {
  if (a.type === "set_gamerule" && (typeof a.value === "number") !== (a.rule === "randomTickSpeed"))
    ctx.addIssue({ code: "custom", path: ["value"], message: "Type de valeur incorrect pour cette gamerule" });
  if (["set_sidebar", "set_tablist", "patch_menu", "patch_system"].includes(a.type) && Object.entries(a).filter(([k, v]) => k !== "scope" && v !== undefined).length < 2)
    ctx.addIssue({ code: "custom", message: "Retouche vide : indique au moins un champ à changer" });
});
export const planSchema = z.strictObject({ summary: z.string().max(900), scope: z.enum(["hub", "bedwars", "duel"]).optional(), actions: z.array(actionSchema).max(8) })
  .refine((p) => p.actions.reduce((n, a) => n + (a.type === "spawn_structure" ? a.width * a.height * a.depth : a.type === "build_custom" ? a.parts.reduce((t, p) => t + p.w * p.h * p.d, 0) : 0), 0) <= MAX_BLOCKS, `Plus de ${MAX_BLOCKS} blocs demandés`)
  .refine((p) => p.actions.length === 1 || p.actions.every((a) => a.type !== "undo_last"), "undo_last doit être la seule action");
export type Action = z.infer<typeof actionSchema>;
export const explain = (e: z.ZodError) => e.issues.map((i) => `${i.path.join(".") || "plan"} : ${i.message}`).join(" | ");
export const label = (a: Action) =>
  a.type === "spawn_structure" ? `Construire ${a.structure} ${a.width}×${a.height}×${a.depth} en ${a.material}`
  : a.type === "set_gamerule" ? `Gamerule ${a.rule} = ${a.value}`
  : a.type === "configure_luckperms_group" ? `Grade ${a.group}`
  : a.type === "build_custom" ? `Construire ${a.name}`
  : a.type === "game_rule" ? `Réapparition ${a.mode} : ${a.respawnSeconds ? `spectateur ${a.respawnSeconds} s` : "immédiate"}`
  : a.type === "set_sidebar" ? (a.title ? `Scoreboard « ${a.title} »` : "Lignes du scoreboard") + (a.scope === "bedwars" ? " (partie BedWars)" : " (hub)")
  : a.type === "set_tablist" ? "TAB"
  : a.type === "patch_menu" ? "Retouche du menu"
  : a.type === "patch_system" ? "Retouche du système"
  : a.type === "create_game_menu" ? `Menu « ${a.title} » : ${a.games.map((g) => g.name).join(", ")}`
  : a.type === "create_system" ? `Système « ${a.name} » (${a.elements.map((e) => e.name).join(", ")})`
  : a.type === "send_title" ? `Titre « ${a.title} »` : "Annuler la dernière opération";

export const CAPABILITIES = {
  modes: ["parkour", "tntrun", "spleef", "bedwars", "duel"],
  gameRules: { respawnSeconds: { modes: ["bedwars", "duel"], min: 0, max: 30 } },
  limits: { actions: 8, blocks: MAX_BLOCKS, prompt: 500 },
  scopes: { hub: "toutes les actions sauf game_rule (dont scoreboard et TAB)", bedwars: "game_rule, set_sidebar", duel: "game_rule" },
  software: SOFTWARE,
  mcVersions: MC_VERSIONS,
  profiles: ["stable_paper_21", "adapter_spigot_bukkit", "legacy_1_8_java8"],
  // HUD en partie : généré par le plugin, un tableau séparé par joueur ; set_sidebar ne vise que le hub
  sidebars: { hub: "set_sidebar", bedwars: "set_sidebar", duel: "plugin" },
} as const;

/** Refus avant tout débit : null = demande acceptable. */
export function refusal(prompt: string, images = 0, targeted = true): string | null {
  const t = prompt.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
  if (prompt.length >= 500 || /(^|\s)(et|ou|avec|de|des|du|le|la|les|un|une|dans|sur|pour|en|a|que|qui|quand)$|([,:;(]|\.\.\.|…)$/.test(t) || (t.split('"').length % 2 === 0) || t.split("«").length !== t.split("»").length)
    return "Demande tronquée ou ambiguë : terminez votre phrase.";
  if (/\b1\.8(\.\d)?\b/.test(t)) return "Choisissez la version dans le sélecteur : le profil 1.8 n'est pas encore livré.";
  const tab = /\btab\b|tablist/.test(t), board = /scoreboard|sidebar|tableau|\bhud\b/.test(t);
  const inGame = /bed ?wars|\bduels?\b|\bgame\b|\bpartie|\bmatch/.test(t) && (!/\b(hub|lobby)\b/.test(t) || /pas (dans|au|sur) (le )?(hub|lobby)/.test(t));
  if (inGame && (tab || (board && (sidebarScope(t) !== "bedwars" || /\bduels?\b/.test(t)))))
    return "En partie, seul le scoreboard BedWars est modifiable (ni TAB ni duel). Citez « BedWars », ou « hub » pour le hub.";
  if (/sky ?wars|egg ?wars|hunger ?games|bed ?wars ?1058/.test(t)) return "Mode ou plugin non pris en charge.";
  if (/generateur|spawner|(fer|\bor|diamants?|emeraudes?)\b.{0,40}toutes les \d|toutes les \d.{0,40}\b(fer|or|diamants?|emeraudes?)\b|(fer|diamant) dans /.test(t))
    return "Les générateurs et l'économie de ressources ne sont pas pris en charge.";
  if (images && !targeted) return "Précisez ce que l'image doit modifier (scoreboard du hub, TAB, menu…).";
  return null;
}

/** Contrôle du plan de l'IA : lève une erreur (donc remboursement) plutôt que d'appliquer à moitié. */
export function guardPlan(plan: { summary: string; actions: Action[] }, current: string[] = [], images = 0) {
  const { actions } = plan;
  const rules = actions.flatMap((a) => (a.type === "game_rule" ? [a.mode] : []));
  const lines = actions.flatMap((a) => (a.type === "set_sidebar" && a.scope !== "bedwars" ? a.lines ?? [] : []));
  if (actions.length && /a faire a la main/i.test(plan.summary.normalize("NFD").replace(/\p{M}/gu, ""))) throw new Error("une partie de la demande n'est pas exécutable");
  if (new Set(rules).size > 1 || (rules.length && actions.some((a) => (a.type === "set_sidebar" && a.scope !== "bedwars") || a.type === "set_tablist"))) throw new Error("scopes mélangés : faites deux demandes");
  if (lines.some((l) => /(fer|or|diamant) dans/i.test(l))) throw new Error("ligne de générateur interdite");
  if (images && lines.length) {
    const next = lines.join("\n");
    if (current.join("\n").match(/%\w+%/g)?.some((v) => !next.includes(v))) throw new Error("variables dynamiques du scoreboard perdues");
    if (lines.some((l) => /(joueurs?|players?|en ligne|online)[^%]*\d|en attente|en cours|waiting|starting/i.test(l))) throw new Error("valeur figée recopiée de l'image");
  }
  return { ...plan, scope: rules[0] ?? (actions.some((a) => a.type === "set_sidebar" && a.scope === "bedwars") ? ("bedwars" as const) : ("hub" as const)) };
}
