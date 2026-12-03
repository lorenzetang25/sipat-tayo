import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { openAdminDatabase } from "./db.mjs";
import { setAdminAccount } from "./auth.mjs";
import { makeServer } from "../server.mjs";

test("admin login, protected CRUD, public updates, logout and restart persistence", async () => {
  const directory = mkdtempSync(join(tmpdir(), "sipat-admin-"));
  const filename = join(directory, "admin.sqlite");
  let store = openAdminDatabase(filename);
  const password = "temporary-test-password";
  setAdminAccount(store.db, "admin", password);
  assert.ok(!store.db.prepare("SELECT password_hash FROM admin_account").get().password_hash.includes(password));
  const server = makeServer({ schedule: async () => [{ id: "official" }] }, store);
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const origin = "http://127.0.0.1:" + server.address().port;
    let cookie;
    const call = (path, method = "GET", body, from = origin, authenticated = true) =>
      fetch(origin + path, { method, headers: {
        Origin: from,
        ...(authenticated && cookie ? { Cookie: cookie } : {}),
        ...(body ? { "Content-Type": "application/json" } : {})
      }, ...(body ? { body: JSON.stringify(body) } : {}) });

    assert.equal((await call("/api/admin/teams")).status, 401);
    assert.equal((await call("/api/admin/teams", "POST", {})).status, 401);
    assert.equal((await call("/api/admin/login", "POST", { username: "admin", password: "incorrect" })).status, 401);
    assert.equal((await call("/api/admin/login", "POST", { username: "admin", password }, "https://unrelated.invalid")).status, 403);
    const login = await call("/api/admin/login", "POST", { username: "admin", password });
    assert.equal(login.status, 200);
    const session = login.headers.get("set-cookie");
    assert.match(session, /HttpOnly; SameSite=Strict/);
    cookie = session.split(";")[0];

    const create = async (entity, record) => {
      const response = await call("/api/admin/" + entity, "POST", record);
      const saved = await response.json();
      assert.equal(response.status, 201, saved.error);
      return saved;
    };
    const update = async (entity, record) => {
      const response = await call("/api/admin/" + entity + "/" + record.id, "PUT", record);
      const saved = await response.json();
      assert.equal(response.status, 200, saved.error);
      return saved;
    };
    const remove = async (entity, id) => {
      assert.equal((await call("/api/admin/" + entity + "/" + id, "DELETE")).status, 200);
    };

    const team = await create("teams", { name: "Test Franchise", abbreviation: "TEST", arena: "Test Arena", conference: "West" });
    const otherTeam = store.list("teams").find((item) => item.id > 0);
    assert.equal((await update("teams", { ...team, name: "Edited Franchise" })).name, "Edited Franchise");
    const player = await create("players", { name: "Test Player", teamId: team.id, jersey: "7", position: "G", points: 12.3 });
    assert.equal((await call("/api/admin/players", "POST", player)).status, 409);
    const transferred = await update("players", { ...player, teamId: otherTeam.id, points: 17.1 });
    assert.equal(transferred.teamId, otherTeam.id);
    const game = await create("games", { homeTeamId: team.id, awayTeamId: otherTeam.id, venue: "Test Arena",
      tipoff: "2026-12-02T20:00:00Z", status: "upcoming" });
    assert.equal((await call("/api/admin/teams/" + team.id, "DELETE")).status, 409);
    const completed = await update("games", { ...game, status: "final", homeScore: 80, awayScore: 70,
      homeQuarters: [20, 20, 20, 20], awayQuarters: [15, 15, 20, 20] });
    assert.equal(completed.homeScore, 80);

    const publicResponse = await call("/api/site-data", "GET", undefined, origin, false);
    const publicData = await publicResponse.json();
    assert.equal(publicData.players.updated[0].points, 17.1);
    assert.equal(publicData.games.updated[0].status, "final");
    assert.equal(publicData.standings.rows.find((row) => row.teamId === team.id).wins, 1);
    assert.deepEqual(await (await call("/api/nba/games")).json(), [{ id: "official" }]);
    assert.equal((await call("/api/admin/overview")).status, 200);
    assert.equal((await call("/api/admin/logout", "POST")).status, 200);
    assert.equal((await call("/api/admin/session")).status, 401);

    const reLogin = await call("/api/admin/login", "POST", { username: "admin", password });
    cookie = reLogin.headers.get("set-cookie").split(";")[0];
    await remove("games", game.id);
    await remove("players", player.id);
    await remove("teams", team.id);
    assert.ok((await (await call("/api/site-data")).json()).games.deleted.includes(game.id));
    const original = await update("teams", { ...otherTeam, arena: "Persistent Arena" });
    server.close();
    await once(server, "close");
    store.close();
    store = openAdminDatabase(filename);
    assert.equal(store.get("teams", original.id).arena, "Persistent Arena");
    assert.equal(store.get("games", game.id), undefined);
    assert.equal(store.activity()[0].action, "Updated");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    store.close();
    rmSync(directory, { recursive: true });
  }
});

test("initial account is idempotent and restricted until credentials change", async () => {
  const store = openAdminDatabase(":memory:");
  const password = "temporary1";
  const replacement = "a-new-long-password";
  assert.equal(setAdminAccount(store.db, "admin", password, { initial: true }), true);
  assert.equal(setAdminAccount(store.db, "other", "different1", { initial: true }), false);
  const server = makeServer({}, store);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const origin = "http://127.0.0.1:" + server.address().port;
    let cookie = "";
    const request = (path, method = "GET", data) => fetch(origin + "/api/admin/" + path, {
      method, headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" },
      ...(data ? { body: JSON.stringify(data) } : {})
    });
    const login = await request("login", "POST", { username: "admin", password });
    assert.equal(login.status, 200);
    cookie = login.headers.get("set-cookie").split(";")[0];
    assert.equal((await (await request("session")).json()).account.mustChangePassword, true);
    assert.equal((await request("overview")).status, 403);
    assert.equal((await request("teams", "POST", {})).status, 403);
    assert.equal((await request("account", "PUT", { username: "owner", currentPassword: "wrong", newPassword: replacement })).status, 400);
    assert.equal((await request("account", "PUT", { username: "owner", currentPassword: password, newPassword: replacement })).status, 200);
    assert.equal((await request("session")).status, 401);
    assert.equal((await request("login", "POST", { username: "admin", password })).status, 401);
    const updated = await request("login", "POST", { username: "owner", password: replacement });
    assert.equal(updated.status, 200);
    assert.equal((await updated.json()).account.mustChangePassword, false);
    cookie = updated.headers.get("set-cookie").split(";")[0];
    assert.equal((await request("overview")).status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    store.close();
  }
});
