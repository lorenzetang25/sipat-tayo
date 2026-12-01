import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const snapshot = new URL("../frontend/src/data/nba-2026-27.json", import.meta.url);
const archive = new URL("../frontend/public/game-data/", import.meta.url);

function remainingSeconds(clock) {
  const match = /^PT(\d+)M(\d+(?:\.\d+)?)S$/.exec(clock ?? "");
  return match ? Number(match[1]) * 60 + Number(match[2]) : -1;
}

test("archived finals agree with official scores and preserve game-day teams", async () => {
  const { games } = JSON.parse(await readFile(snapshot, "utf8"));
  const finals = games.filter((game) => game.status === "final");
  assert.ok(finals.length > 0);

  for (const game of finals) {
    const detail = JSON.parse(await readFile(new URL(game.id + ".json", archive), "utf8"));
    assert.equal(detail.id, game.id);
    for (const [side, id, score] of [
      [detail.away, game.awayTeamId, game.awayScore],
      [detail.home, game.homeTeamId, game.homeScore]
    ]) {
      assert.equal(side.id, id, game.id);
      assert.equal(side.score, score, game.id);
      assert.equal(side.quarters.reduce((sum, value) => sum + value, 0), score, game.id);
      assert.equal(side.players.reduce((sum, player) => sum + (player.points ?? 0), 0), score, game.id);
      assert.equal(new Set(side.players.map((player) => player.id)).size, side.players.length, game.id);
      assert.equal(side.players.filter((player) => player.starter).length, 5, game.id);
    }
    assert.ok(detail.plays.length > 0, game.id);
    assert.equal(new Set(detail.plays.map((play) => play[0])).size, detail.plays.length, game.id);
    assert.ok(detail.plays.every((play, index, plays) => {
      if (!index) return true;
      const prior = plays[index - 1];
      return play[1] > prior[1] || (play[1] === prior[1] && remainingSeconds(play[2]) <= remainingSeconds(prior[2]));
    }), game.id + " play order");
  }
});
