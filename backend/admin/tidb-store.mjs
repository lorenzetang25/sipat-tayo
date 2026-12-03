import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { tidbPool } from "../tidb.mjs";
import { standingsFor } from "./standings.mjs";
import { validate } from "./validation.mjs";

const readData = (file) => JSON.parse(readFileSync(new URL("../../frontend/src/data/" + file, import.meta.url), "utf8"));
const baseline = readData("nba-standings-2026-27.json");
const originalGames = readData("nba-2026-27.json").games;
const entities = ["teams", "players", "games"];
const columns = {
  teams: ["id", "name", "abbreviation", "data", "changed"],
  players: ["id", "team_id", "data", "changed"],
  games: ["id", "home_id", "away_id", "tipoff", "data", "changed"]
};

function table(entity) {
  if (!entities.includes(entity)) throw new Error("Unknown record type.");
  return entity;
}

const notFound = () => Object.assign(new Error("Record not found."), { status: 404 });

export async function openTiDBAdminDatabase() {
  if (!process.env.TIDB_DATABASE) throw new Error("Set TIDB_DATABASE to the migrated database.");
  const pool = await tidbPool();
  try {
    const [rows] = await pool.execute("SELECT marker FROM admin_metadata WHERE marker = 'sqlite-import-v1'");
    if (!rows.length) throw new Error("Import the SQLite database before enabling TiDB.");
  } catch (error) {
    await pool.end();
    throw error;
  }

  async function transaction(work, lock = true) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      if (lock) await connection.query("SELECT marker FROM admin_metadata WHERE marker = 'write-lock' FOR UPDATE");
      const result = await work(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  const db = {
    prepare(sql) {
      return {
        async get(...params) {
          const [rows] = await pool.execute(sql, params);
          return rows[0];
        },
        async run(...params) {
          const [result] = await pool.execute(sql, params);
          return result;
        }
      };
    },
    async updateAccount(admin, username, hash) {
      return transaction(async (connection) => {
        const [result] = await connection.execute(
          "UPDATE admin_account SET username = ?, password_hash = ?, updated_at = ?, must_change_password = 0 WHERE id = 1 AND username = ? AND password_hash = ?",
          [username, hash ?? admin.password_hash, new Date().toISOString(), admin.username, admin.password_hash]
        );
        if (!result.affectedRows) throw Object.assign(new Error("Account changed. Sign in again."), { status: 401 });
        await connection.execute("DELETE FROM admin_sessions");
      });
    },
    async issueSession(previous, value, expires, admin) {
      return transaction(async (connection) => {
        const [rows] = await connection.execute("SELECT username,password_hash FROM admin_account WHERE id = 1");
        if (rows[0]?.username !== admin.username || rows[0].password_hash !== admin.password_hash) return false;
        if (previous) await connection.execute("DELETE FROM admin_sessions WHERE token_hash = ?", [previous]);
        await connection.execute("DELETE FROM admin_sessions WHERE expires <= ?", [Date.now()]);
        await connection.execute("INSERT INTO admin_sessions VALUES (?,?)", [value, expires]);
        return true;
      });
    }
  };

  async function list(entity, connection = pool) {
    const [rows] = await connection.execute(`SELECT data FROM ${table(entity)} ORDER BY id`);
    return rows.map(({ data }) => JSON.parse(data));
  }

  async function get(entity, id, connection = pool) {
    const [rows] = await connection.execute(`SELECT data FROM ${table(entity)} WHERE id = ?`, [id]);
    return rows[0] && JSON.parse(rows[0].data);
  }

  async function standings(connection) {
    const teams = await list("teams", connection);
    const games = await list("games", connection);
    return standingsFor(baseline, originalGames, teams, games);
  }

  async function log(connection, entity, record, action) {
    await connection.execute("INSERT INTO activity (entity,record_id,action,label,timestamp) VALUES (?,?,?,?,?)",
      [entity, String(record.id), action, record.name ?? record.id, new Date().toISOString()]);
  }

  return {
    db, list, get,
    close: () => pool.end(),
    async activity() {
      const [rows] = await pool.query("SELECT * FROM activity ORDER BY id DESC LIMIT 20");
      return rows;
    },
    standings: () => transaction(standings, false),
    async save(entity, id, input) {
      table(entity);
      return transaction(async (connection) => {
        const existing = id == null ? null : await get(entity, id, connection);
        if (id != null && !existing) throw notFound();
        const teams = entity === "teams" ? [] : await list("teams", connection);
        const record = validate(entity, input, existing, (teamId) => teams.find((team) => team.id === teamId));
        if (existing) record.id = existing.id;
        else if (entity === "games") record.id = "local-" + randomUUID();
        else {
          const [[{ id: next }]] = await connection.execute(
            "SELECT LEAST(0, COALESCE(MIN(CAST(record_id AS SIGNED)), 0)) - 1 AS id FROM activity WHERE entity = ?", [entity]);
          record.id = Number(next);
        }
        if (entity === "players") {
          const [duplicates] = await connection.execute(`SELECT 1 FROM players WHERE team_id <=> ? AND
            lower(json_unquote(json_extract(data, '$.name'))) = lower(?) AND
            coalesce(json_unquote(json_extract(data, '$.jersey')), '') = ? AND id <> ? LIMIT 1`,
          [record.teamId, record.name, record.jersey, record.id]);
          if (duplicates.length) throw Object.assign(new Error("A matching player already exists on that roster."), { status: 409 });
        }
        const names = columns[entity];
        const values = entity === "teams" ? [record.name, record.abbreviation] :
          entity === "players" ? [record.teamId] : [record.homeTeamId, record.awayTeamId, record.tipoff];
        const fields = [...values, JSON.stringify(record), 1];
        if (existing) await connection.execute(`UPDATE ${entity} SET ${names.slice(1).map((name) => name + "=?").join(",")} WHERE id=?`, [...fields, record.id]);
        else await connection.execute(`INSERT INTO ${entity} (${names.join(",")}) VALUES (${names.map(() => "?").join(",")})`, [record.id, ...fields]);
        await log(connection, entity, record, existing ? "Updated" : "Added");
        return record;
      });
    },
    async remove(entity, id) {
      return transaction(async (connection) => {
        const existing = await get(entity, id, connection);
        if (!existing) throw notFound();
        await connection.execute(`DELETE FROM ${table(entity)} WHERE id = ?`, [id]);
        await log(connection, entity, existing, "Deleted");
      });
    },
    async publicChanges() {
      return transaction(async (connection) => {
        const changes = {};
        for (const entity of entities) {
          const [rows] = await connection.query(`SELECT data FROM ${entity} WHERE changed = 1`);
          const [removed] = await connection.execute(`SELECT DISTINCT a.record_id FROM activity a
            WHERE a.entity = ? AND a.action = 'Deleted' AND NOT EXISTS (
              SELECT 1 FROM ${entity} r WHERE r.id = ${entity === "games" ? "a.record_id" : "CAST(a.record_id AS SIGNED)"} )`, [entity]);
          changes[entity] = {
            updated: rows.map(({ data }) => JSON.parse(data)),
            deleted: removed.map(({ record_id }) => entity === "games" ? record_id : Number(record_id))
          };
        }
        if (Object.values(changes).some(({ updated, deleted }) => updated.length || deleted.length)) changes.standings = await standings(connection);
        return changes;
      }, false);
    }
  };
}
