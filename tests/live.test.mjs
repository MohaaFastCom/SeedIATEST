import test from "node:test";
import assert from "node:assert/strict";
import { refusal, guardPlan } from "../src/lib/live/contract.ts";
import { enforce } from "../src/lib/live/patch.ts";
const bar = (lines) => ({ summary: "", actions: [{ type: "set_sidebar", lines }] });
const rule = { type: "game_rule", mode: "bedwars", respawnSeconds: 5 };
test("BedWars ne touche pas le hub", () => {
  assert.ok(refusal("Change le scoreboard seulement en game BedWars"));
  assert.throws(() => guardPlan({ summary: "", actions: [rule, ...bar(["x"]).actions] }));
  assert.equal(guardPlan({ summary: "", actions: [rule] }).scope, "bedwars");
  assert.equal(refusal("Change le scoreboard du hub"), null);
});
test("générateur, SkyWars, prompt tronqué", () => {
  for (const p of ["Fais spawn du fer toutes les 2s", "Ajoute un SkyWars", "Change le scoreboard avec"]) assert.ok(refusal(p), p);
});
test("image : variables conservées", () => {
  assert.throws(() => guardPlan(bar(["Joueurs: 12"]), ["%online%"], 1));
  assert.equal(guardPlan(bar(["&bJoueurs: %online%"]), ["%online%"], 1).scope, "hub");
});
test("Undo vise la révision en place, seul", () => {
  assert.deepEqual(enforce([{ type: "undo_last" }], "", { protocol: 3, revision: "r2" }), [{ type: "undo_last", revision: "r2" }]);
});
test("variantes BedWars refusées, 1.8.9 refusé", () => {
  for (const p of ["Scoreboard pour les parties de bedwars", "Sidebar quand on joue au bedwars, pas au hub", "Passe le PvP en 1.8.9"]) assert.ok(refusal(p), p);
  assert.equal(refusal("Scoreboard du lobby en bleu"), null);
});
