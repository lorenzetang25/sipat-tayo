import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { standingsFor } from "./standings.mjs";
import { validate } from "./validation.mjs";

const readData = (file) => JSON.parse(readFileSync(new URL("../../frontend/src/data/" + file, import.meta.url), "utf8"));
const snapshot = readData("nba-2026-27.json");
const baseline = readData("nba-standings-2026-27.json");
const schema = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
const entities = ["teams", "players", "games"];

function table(entity) {
  if (!entities.includes(entity)) throw new Error("Unknown record type.");
  return entity;
}

export function openAdminDatabase(path) {
  const db = new DatabaseSync(path);
  db.exec(schema);
  const writes = {
    teams: db.prepare(`INSERT INTO teams (id,name,abbreviation,data,changed) VALUES (?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET name=excluded.name,abbreviation=excluded.abbreviation,data=excluded.data,changed=excluded.changed`),
    players: db.prepare(`INSERT INTO players (id,team_id,data,changed) VALUES (?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET team_id=excluded.team_id,data=excluded.data,changed=excluded.changed`),
    games: db.prepare(`INSERT INTO games (id,home_id,away_id,tipoff,data,changed) VALUES (?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET home_id=excluded.home_id,away_id=excluded.away_id,tipoff=excluded.tipoff,data=excluded.data,changed=excluded.changed`)
  };

  function transaction(work) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = work();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  function write(entity, record, changed) {
    const { id } = record;
    const values = entity === "teams" ? [record.name, record.abbreviation] :
      entity === "players" ? [record.teamId] : [record.homeTeamId, record.awayTeamId, record.tipoff];
    writes[entity].run(id, ...values, JSON.stringify(record), changed);
  }

  transaction(() => {
    const columns = new Set(db.prepare("PRAGMA table_info(admin_account)").all().map((column) => column.name));
    if (!columns.has("role")) db.exec("ALTER TABLE admin_account ADD COLUMN role TEXT NOT NULL DEFAULT 'Administrator' CHECK (role = 'Administrator')");
    if (!columns.has("created_at")) db.exec("ALTER TABLE admin_account ADD COLUMN created_at TEXT NOT NULL DEFAULT ''");
    if (!columns.has("updated_at")) db.exec("ALTER TABLE admin_account ADD COLUMN updated_at TEXT NOT NULL DEFAULT ''");
    if (!columns.has("must_change_password")) db.exec("ALTER TABLE admin_account ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1))");
    const now = new Date().toISOString();
    db.prepare("UPDATE admin_account SET created_at = ? WHERE created_at = ''").run(now);
    db.prepare("UPDATE admin_account SET updated_at = created_at WHERE updated_at = ''").run();
    if (db.prepare("SELECT 1 FROM admin_metadata WHERE key = ?").get("snapshot-imported")) return;
    for (const entity of entities) {
      for (const record of snapshot[entity]) write(entity, record, 0);
    }
    db.prepare("INSERT INTO admin_metadata VALUES (?)").run("snapshot-imported");
  });

  const list = (entity) => db.prepare(`SELECT data FROM ${table(entity)} ORDER BY id`).all().map(({ data }) => JSON.parse(data));
  const get = (entity, id) => {
    const row = db.prepare(`SELECT data FROM ${table(entity)} WHERE id = ?`).get(id);
    return row && JSON.parse(row.data);
  };
  const activity = () => db.prepare("SELECT * FROM activity ORDER BY id DESC LIMIT 20").all();
  const log = db.prepare("INSERT INTO activity (entity,record_id,action,label,timestamp) VALUES (?,?,?,?,?)");
  const recordChange = (entity, record, action) => log.run(entity, String(record.id), action, record.name ?? record.id, new Date().toISOString());
  const localId = db.prepare("SELECT MIN(0, COALESCE(MIN(CAST(record_id AS INTEGER)), 0)) - 1 AS id FROM activity WHERE entity = ?");
  const duplicatePlayer = db.prepare(`SELECT 1 FROM players WHERE team_id IS ?
    AND lower(json_extract(data, '$.name')) = lower(?) AND COALESCE(json_extract(data, '$.jersey'), '') = ? AND id <> ?`);
  const standings = () => standingsFor(baseline, snapshot.games, list("teams"), list("games"));

  return {
    db, list, get, activity, standings, close: () => db.close(),
    save(entity, id, input) {
      table(entity);
      return transaction(() => {
        const existing = id == null ? null : get(entity, id);
        if (id != null && !existing) throw Object.assign(new Error("Record not found."), { status: 404 });
        const record = validate(entity, input, existing, (teamId) => get("teams", teamId));
        record.id = existing?.id ?? (entity === "games" ? "local-" + randomUUID() : localId.get(entity).id);
        if (entity === "players" && duplicatePlayer.get(record.teamId, record.name, record.jersey, record.id)) {
          throw Object.assign(new Error("A matching player already exists on that roster."), { status: 409 });
        }
        write(entity, record, 1);
        recordChange(entity, record, existing ? "Updated" : "Added");
        return record;
      });
    },
    remove(entity, id) {
      return transaction(() => {
        const existing = get(entity, id);
        if (!existing) throw Object.assign(new Error("Record not found."), { status: 404 });
        db.prepare(`DELETE FROM ${table(entity)} WHERE id = ?`).run(id);
        recordChange(entity, existing, "Deleted");
      });
    },
    publicChanges() {
      const result = {};
      for (const entity of entities) {
        const updated = db.prepare(`SELECT data FROM ${entity} WHERE changed = 1`).all().map(({ data }) => JSON.parse(data));
        const deleted = db.prepare("SELECT DISTINCT record_id FROM activity WHERE action = 'Deleted' AND entity = ?").all(entity)
          .map(({ record_id }) => entity === "games" ? record_id : Number(record_id))
          .filter((id) => !get(entity, id));
        result[entity] = { updated, deleted };
      }
      if (Object.values(result).some(({ updated, deleted }) => updated.length || deleted.length)) result.standings = standings();
      return result;
    }
  };
}
