import test from "node:test";
import assert from "node:assert/strict";
import { openAdminDatabase } from "./db.mjs";

test("team changes preserve references and generate activity", () => {
  const store = openAdminDatabase(":memory:");
  const team = store.list("teams")[0];
  assert.throws(() => store.remove("teams", team.id));
  const update = store.save("teams", team.id, { ...team, arena: "Updated Arena" });
  assert.equal(update.arena, "Updated Arena");
  assert.equal(store.publicChanges().teams.updated[0].arena, "Updated Arena");
  assert.equal(store.activity()[0].action, "Updated");
  store.close();
});

test("games reject self matchups and incorrect final quarter totals", () => {
  const store = openAdminDatabase(":memory:");
  const game = store.list("games").find((item) => item.status === "final");
  assert.throws(() => store.save("games", game.id, { ...game, awayTeamId: game.homeTeamId }));
  assert.throws(() => store.save("games", game.id, { ...game, homeQuarters: [1, 2, 3, 4] }));
  store.close();
});
