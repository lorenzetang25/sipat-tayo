import assert from "node:assert/strict";
import { test } from "node:test";
import { createNbaFeed, normalizePlayByPlay } from "./nba.mjs";
import { makeServer } from "./server.mjs";

const id = "5274e445-32fb-4235-b2f4-2a8459d86fe3";

test("the live feed preserves play identity and reports verified halftime", () => {
  const game = { status: "inprogress", quarter: 2, periods: [{ sequence: 2, events: [
    { id: "made", sequence: 1, description: "Made three-pointer", event_type: "threepointmade",
      attribution: { alias: "LAL" }, statistics: [{ player: { reference: "1629029", full_name: "Luka Doncic" } }] },
    { id: "end", sequence: 2, description: "End of 2nd Quarter", clock: "00:00", home_points: 61, away_points: 60 }
  ] }] };
  const result = normalizePlayByPlay(game, { id, homeAlias: "LAL", awayAlias: "GSW" });
  assert.equal(result.status, "halftime");
  assert.equal(result.homeAlias, "LAL");
  assert.equal(result.homeScore, 61);
  assert.equal(result.plays[1].playerId, 1629029);
  assert.equal(result.plays[1].teamAlias, "LAL");
  assert.equal(result.plays[1].type, "threepointmade");
});

test("shared feed loads the Eastern schedule and follows a game from Live to Final", async () => {
  let now = Date.parse("2026-12-02T02:00:00Z");
  let finished = false;
  const requests = [];
  const game = {
    id, status: "inprogress", scheduled: "2026-12-02T01:30:00Z",
    home: { name: "Home" }, away: { name: "Away" }
  };

  const feed = createNbaFeed({
    apiKey: "test-key", now: () => now,
    fetchData: async (url, options) => {
      requests.push(url);
      assert.equal(options.headers["x-api-key"], "test-key");
      if (url.includes("/schedule")) {
        return Response.json({ games: url.includes("/2026/12/01/") ? [game] : [] });
      }
      if (url.includes("/daily_injuries")) return Response.json({ teams: [] });
      return Response.json({ ...game, status: finished ? "complete" : "inprogress", quarter: 4,
        periods: [{ sequence: 4, events: [
          { id: "shot", sequence: 1, description: "Made three-pointer", home_points: 101, away_points: 98 },
          { id: "timeout", sequence: 2, description: "Timeout", clock: "00:24" }
        ] }] });
    }
  });

  const [first, second] = await Promise.all([feed.details(id), feed.details(id)]);
  assert.equal(requests.length, 5);
  assert.ok(requests.some((url) => url.includes("/2026/11/30/schedule")));
  assert.deepEqual(first, second);
  assert.equal(first.status, "live");
  assert.equal(first.clock, "00:24");
  assert.equal(first.homeScore, 101);
  assert.equal(first.awayScore, 98);
  assert.deepEqual(first.plays.map((play) => play.id), ["timeout", "shot"]);
  await feed.details(id);
  assert.equal(requests.length, 5);
  now += 15001;
  finished = true;
  assert.equal((await feed.details(id)).status, "final");
  assert.equal(requests.length, 7);
  await assert.rejects(feed.details("unknown"), { status: 404 });
});

test("upcoming matchup returns current rosters and verified injury statuses without requesting play-by-play", async () => {
  const now = Date.parse("2026-12-03T00:00:00Z");
  const homeId = "583ecdf1-fb46-11e1-82cb-f4ce4684ea4c";
  const game = { id, scheduled: "2026-12-03T01:00:00Z", status: "scheduled",
    home: { id: homeId, reference: "1610612755" }, away: { reference: "1610612743" } };
  const seen = [];
  const starter = { reference: "1630178", full_name: "Tyrese Maxey", active: true, starter: true, primary_position: "PG" };
  const feed = createNbaFeed({ apiKey: "fixture", now: () => now, fetchData: async (url) => {
    seen.push(url);
    if (url.endsWith("/schedule.json")) return Response.json({ games: url.includes("/2026/12/02/") ? [game] : [] });
    if (url.endsWith("/summary.json")) return Response.json({ ...game, home: { ...game.home, players: [starter] } });
    if (url.endsWith("/profile.json")) return Response.json({ players: [starter, { ...starter, reference: "42", status: "FA" }] });
    if (url.endsWith("/daily_injuries.json")) return Response.json({ teams: [{ reference: "1610612743", players: [{
      reference: "1629611", full_name: "Bol Bol", injuries: [{ status: "Day To Day",
        comment: "The team has listed him as QUESTIONABLE for the game.", desc: "Ankle", update_date: "2026-12-02" }]
    }] }] });
    throw Error("Unexpected request");
  } });
  const result = await feed.details(id);
  assert.equal(result.status, "upcoming");
  assert.equal(result.box.home.players[0].starter, true);
  assert.equal(result.homeRoster.length, 1);
  assert.equal(result.injuries[0].status, "Questionable");
  assert.equal(result.injuriesUpdatedAt, new Date(now).toISOString());
  assert.equal(seen.some((url) => url.includes("/pbp")), false);
  await feed.details(id);
  assert.equal(seen.filter((url) => url.endsWith("/profile.json")).length, 1);
});

test("HTTP API reports missing configuration without exposing secrets", async () => {
  const server = makeServer(createNbaFeed({ apiKey: "" }));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const base = "http://127.0.0.1:" + server.address().port;
    const response = await fetch(base + "/api/nba/games");
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /server-side API key/);
    assert.equal((await fetch(base + "/api/nba/games/unknown")).status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
