import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync, backup } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { tidbPool } from "../tidb.mjs";

const target = process.env.TIDB_MIGRATION_DATABASE || "sipat_tayo";
if (!/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(target)) throw new Error("Invalid migration database name.");
const source = process.env.ADMIN_DB_PATH || new URL("../admin.sqlite", import.meta.url);
const tables = {
  teams: "id,name,abbreviation,data,changed",
  players: "id,team_id,data,changed",
  games: "id,home_id,away_id,tipoff,data,changed",
  activity: "id,entity,record_id,action,label,timestamp",
  admin_account: "id,username,password_hash,role,created_at,updated_at,must_change_password"
};
const filename = fileURLToPath(new URL("../admin-backup-" + Date.now() + ".sqlite", import.meta.url));
const sqlite = new DatabaseSync(source, { readOnly: true });
let pool;
let migration;
try {
  await backup(sqlite, filename);
  const copy = new DatabaseSync(filename, { readOnly: true });
  let records;
  try {
    records = Object.fromEntries(Object.entries(tables).map(([table, columns]) =>
      [table, copy.prepare(`SELECT ${columns} FROM ${table} ORDER BY id`).all().map((row) => ({ ...row }))]));
  } finally { copy.close(); }
  pool = await tidbPool(null);
  await pool.query("CREATE DATABASE IF NOT EXISTS ??", [target]);
  await pool.end();
  pool = await tidbPool(target);
  migration = await pool.getConnection();
  const schema = await readFile(new URL("./tidb-schema.sql", import.meta.url), "utf8");
  for (const sql of schema.split(";").map((part) => part.trim()).filter(Boolean)) await migration.query(sql);
  await migration.query("INSERT IGNORE INTO admin_metadata VALUES ('write-lock')");
  await migration.beginTransaction();
  await migration.query("SELECT marker FROM admin_metadata WHERE marker = 'write-lock' FOR UPDATE");
  const [metadata] = await migration.query("SELECT marker FROM admin_metadata WHERE marker = 'sqlite-import-v1'");
  if (metadata.length) {
    await migration.rollback();
    throw new Error("This TiDB database has already been migrated.");
  }
  for (const [table, columns] of Object.entries(tables)) {
    const [[{ count }]] = await migration.query(`SELECT count(*) AS count FROM ${table}`);
    if (Number(count)) throw new Error("Migration target already contains data.");
    const rows = records[table];
    for (let offset = 0; offset < rows.length; offset += 100) {
      await migration.query(`INSERT INTO ${table} (${columns}) VALUES ?`, [rows.slice(offset, offset + 100).map(Object.values)]);
    }
    const [actual] = await migration.query(`SELECT ${columns} FROM ${table} ORDER BY id`);
    assert.ok(JSON.stringify(actual) === JSON.stringify(rows), "Verification mismatch in " + table);
    console.log(table + ": " + rows.length + " verified rows");
  }
  await migration.query("INSERT INTO admin_metadata VALUES ('sqlite-import-v1')");
  await migration.commit();
  console.log("Migration verified in " + target + ". SQLite backup: " + filename);
} catch (error) {
  await migration?.rollback().catch(() => {});
  console.error("Migration stopped: " + (error.code ?? error.message));
  process.exitCode = 1;
} finally {
  migration?.release();
  await pool?.end();
  sqlite.close();
}
