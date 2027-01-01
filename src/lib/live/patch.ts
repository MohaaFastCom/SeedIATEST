import { sidebarScope, type Action } from "./contract.ts";

/** Ce que le plugin dit exister en jeu (live_sessions.state). */
export type State = {
  protocol: number;
  revision: string;
  sidebar?: { title?: string; lines?: string[] };
  tab?: object;
  menu?: { games: { mode: string; name: string }[] };
  system?: object;
  matchRules?: Record<string, number>;
  groups?: Record<string, string>;
};

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/’/g, "'");
const EDIT = /\b(renomm|rebaptis|chang|modifi|remplac|corrig|mettre|mets?\b|enlev|retir|supprim|ajust)/;
const EXTERNAL = /anti-?(triche|cheat)|\bplugins?\b|essentials|worldguard|worldedit|coreprotect|viaversion|geyser|mythicmobs|multiverse|\bvault\b|grimac|vulcan/;
const BROAD = /\b(un|mon|notre) serveur\b|\bcomplet\b|\bunivers\b|\b(smp|skyblock|survie|prison|factions)\b/;
const BUILD = /construi|\bbuild\b|lobby|\bhub\b|spawn|arene|maison|chateau|\btour\b|\bmur\b|plateforme|\bmonde\b|\bmap\b|decor/;
const BUILD_VERB = /construi|\bbati[rs]?\b|\bbuild\b|agrandi|reconstrui|remplace[rz]? (le |la |mon |ma |l')?(lobby|hub|spawn|arene|maison|chateau)/;
// « un lobby » est à créer ; « le lobby », « du lobby » désignent l'existant
const NEW_BUILD = /\b(un|une) (grand |grande |petit |petite |nouveau |nouvel |nouvelle |joli |jolie )?(lobby|hub|spawn|arene|maison|chateau|tour|mur|plateforme)\b/;
const BUILDS: Action["type"][] = ["spawn_structure", "build_custom", "build_template"];
const TARGETS: [RegExp, Action["type"][]][] = [
  [/scoreboard|sidebar|tableau/, ["set_sidebar"]],
  [/\btab\b|tablist|liste des joueurs/, ["set_tablist"]],
  [/\bgrades?\b|\brangs?\b|\branks?\b|prefix/, ["configure_luckperms_group", "set_tablist"]],
  [/\bmenu\b|boussole|mini-?jeu|\bjeux?\b|parkour|spleef|\btnt|skywars|bedwars|\bduels?\b|\bpvp\b/, ["create_game_menu", "patch_menu"]],
  [/boutique|\bshop\b|\bkits?\b|\bpnj\b|\bnpc\b|commande|recompense|vendeur|rejoi|connect|connexion|bienvenue/, ["create_system", "patch_system"]],
  [/\btitres?\b|annonce/, ["send_title"]],
  [/inventaire|gamerule|degats de chute|meteo|cycle|\bnuit\b|\bmobs?\b|grief|tickspeed/, ["set_gamerule"]],
];

/** La demande sans les nouvelles valeurs : « renomme le scoreboard en Lobby Royal » ne vise pas le lobby. */
function subject(prompt: string) {
  const text = plain(prompt).replace(/["«“][^"»”]*["»”]/g, " ");
  return EDIT.test(text) ? text.replace(/\s(en|par)\s.*?(?=\s(dans|sur|et|du|de|des|au)\s|[,.;:!?]|$)/g, " ") : text;
}

const RESPAWN = /respawn|reapparai|reapparition|spectat|decompte|compte a rebours/;
const DEATH = /\b(mort|morts|meurt|meurent|meurs|mourir)\b/;
const PVP_MODE = /bed ?wars|\bduels?\b/;
function asksRule(prompt: string) {
  // subject() coupe « en spectateur » : on ne s'y limite que pour un renommage
  const text = /renomm|rebaptis|\b(nom|titre)\b/.test(plain(prompt)) ? subject(prompt) : plain(prompt).replace(/["«“][^"»”]*["»”]/g, " ");
  return RESPAWN.test(text) || (DEATH.test(text) && PVP_MODE.test(text));
}
/** Les plugins avant le protocole 3 ne connaissent pas game_rule. */
export const knowsRules = (state: State | null) => (state?.protocol ?? 0) >= 3;

export const isEdit = (prompt: string) => EDIT.test(subject(prompt));

/** Types d'actions que la demande autorise ; null = création libre ; vide = rien d'exécutable (plugin externe). */
export function scope(prompt: string): Set<Action["type"]> | null {
  const text = subject(prompt), edit = EDIT.test(text), external = EXTERNAL.test(text);
  const types = TARGETS.filter(([re]) => re.test(text)).flatMap(([, t]) => t);
  if (BUILD_VERB.test(text) || (!external && (types.length ? NEW_BUILD : BUILD).test(text))) types.push(...BUILDS);
  if (asksRule(prompt)) types.push("game_rule");
  if (external) return new Set(types);
  if (!edit && BROAD.test(text)) return null;
  return types.length ? new Set(types) : null;
}

const same = (a: string, b: string) => plain(a.replace(/&./g, "")).trim() === plain(b.replace(/&./g, "")).trim();

/** Filtre appliqué après l'IA : quoi qu'elle renvoie, rien hors de la demande n'atteint le serveur. */
export function enforce(actions: Action[], prompt: string, state: State | null): Action[] {
  const allowed = scope(prompt), text = subject(prompt), edit = EDIT.test(text);
  const renameOnly = /renomm|rebaptis|(chang|modifi)\w* (la couleur du |le |son )?(nom|titre)/.test(text) && !/ligne|contenu|ajout|enlev|retir|supprim|\bet\b/.test(text);
  const startOver = /refai|recree|a zero|reinitialis|(remplace|change)[rz]? (tout|toute|le menu|la boutique|le systeme)/.test(text);
  // Règle sur un jeu déjà présent : le menu reste intact
  const ruleOnly = !/\b(cree[rz]?|ajout\w*|nouveau|nouvel|menu|boussole|renomm\w*|taille|agrandi\w*|carte|bloc|description)\b/.test(text)
    && actions.some((r) => r.type === "game_rule" && state?.menu?.games.some((g) => g.mode === r.mode));
  const bedwars = /scoreboard|sidebar|tableau|\bhud\b/.test(text) && sidebarScope(prompt) === "bedwars";
  return actions.flatMap((a): Action[] => {
    if (bedwars && a.type !== "set_sidebar" && a.type !== "game_rule" && !/ajout|\bcree|\bmenu\b/.test(text)) return [];
    // La portée est fixée ici, jamais par l'IA ; un ancien plugin écrirait dans le hub
    if (a.type === "set_sidebar") {
      if (allowed && !allowed.has(a.type)) return [];
      const { scope: _s, ...board } = a;
      if (bedwars) return (state?.protocol ?? 0) >= 4 ? [{ ...board, scope: "bedwars" }] : [];
      return renameOnly && board.title !== undefined && state?.sidebar?.lines ? [{ type: a.type, title: board.title }] : [board];
    }
    if (a.type === "undo_last") return [state?.revision ? { type: a.type, revision: state.revision } : { type: a.type }];
    if (allowed && !allowed.has(a.type)) return [];
    if (a.type === "game_rule" && !knowsRules(state)) return [];
    if (ruleOnly && (a.type === "patch_menu" || a.type === "create_game_menu")) return [];
    // Sans état, le plugin est ancien : il ne connaît pas les retouches
    if ((a.type === "patch_menu" || a.type === "patch_system") && !state) return [];
    // Retouche d'un grade : dans le TAB, seul le format des pseudos peut changer
    if (a.type === "set_tablist" && edit && allowed?.has("configure_luckperms_group") && !/en-?tete|header|pied|footer/.test(text))
      return a.nameFormat === undefined ? [] : [{ type: a.type, nameFormat: a.nameFormat }];
    // Menu ou système déjà en place : on complète sans effacer
    if (a.type === "create_game_menu" && state?.menu && !startOver) {
      const have = state.menu.games;
      const add = a.games.filter((g) => !have.some((h) => same(h.name, g.name))
        && (!have.some((h) => h.mode === g.mode) || text.includes(g.mode === "tntrun" ? "tnt" : g.mode)));
      return add.length ? [{ type: "patch_menu", add }] : [];
    }
    if (a.type === "create_system" && state?.system && !startOver)
      return [{ type: "patch_system", upsert: a.elements, ...(a.coinsPerKill ? { coinsPerKill: a.coinsPerKill } : {}), ...(a.coinsPerMob ? { coinsPerMob: a.coinsPerMob } : {}) }];
    return [a];
  });
}

export function describe(state: State | null) {
  if (!state) return "\nÉtat actuel inconnu : pour une retouche, n'envoie que les champs demandés ; pour une création, envoie tout.";
  const { protocol: _p, revision: _r, ...inPlace } = state;
  return `\nÉTAT ACTUEL DU SERVEUR (déjà en place ; à conserver tel quel) :\n${JSON.stringify(inPlace).slice(0, 12_000)}`;
}
