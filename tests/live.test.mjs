import test from "node:test";
import assert from "node:assert/strict";
import { refusal, guardPlan, profileFor } from "../src/lib/live/contract.ts";
import { enforce } from "../src/lib/live/patch.ts";
const bar = (lines) => ({ summary: "", actions: [{ type: "set_sidebar", lines }] });
const rule = { type: "game_rule", mode: "bedwars", respawnSeconds: 5 };
test("BedWars ne touche pas le hub", () => {
  assert.equal(refusal("Change le scoreboard seulement en game BedWars"), null);
  const p = "Change le scoreboard en game BedWars", a = bar(["x"]).actions;
  assert.equal(enforce(a, p, { protocol: 4, revision: "r" })[0].scope, "bedwars");
  assert.deepEqual(enforce(a, p, { protocol: 3, revision: "r" }), []);
  assert.equal(enforce([{ ...a[0], scope: "bedwars" }], "Change le scoreboard du hub", null)[0].scope, undefined);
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
  for (const p of ["Scoreboard en partie de duel", "TAB pendant la partie bedwars", "Passe le PvP en 1.8.9"]) assert.ok(refusal(p), p);
  assert.equal(refusal("Scoreboard du lobby en bleu"), null);
});
test("profils serveur", () => {
  assert.equal(profileFor("paper", "1.21.4").id, "stable_paper_21");
  assert.equal(profileFor("purpur", "1.21").ready, true);
  for (const [s, v] of [["spigot", "1.21.4"], ["bukkit", "1.16.5"], ["paper", "1.20.4"], ["custom", "1.21"]]) assert.equal(profileFor(s, v).id, "adapter_spigot_bukkit");
  for (const v of ["1.8.8", "1.8.9"]) assert.equal(profileFor("spigot", v).id, "legacy_1_8_java8");
});
