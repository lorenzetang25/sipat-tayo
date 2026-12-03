import { readFile } from "node:fs/promises";
import { createConnection } from "mysql2/promise";

const required = ["TIDB_HOST", "TIDB_USER", "TIDB_PASSWORD", "TIDB_DATABASE"];
const missing = required.filter((key) => !process.env[key]);
const port = Number(process.env.TIDB_PORT || 4000);

if (missing.length || !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(missing.length ? "Set these values in backend/.env: " + missing.join(", ") : "Set a valid TIDB_PORT.");
  process.exitCode = 1;
} else {
  let connection;
  try {
    const ca = process.env.TIDB_CA_PATH ? await readFile(process.env.TIDB_CA_PATH) : undefined;
    connection = await createConnection({
      host: process.env.TIDB_HOST,
      port,
      user: process.env.TIDB_USER,
      password: process.env.TIDB_PASSWORD,
      database: process.env.TIDB_DATABASE,
      connectTimeout: 10000,
      ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true, verifyIdentity: true, ca }
    });
    await connection.query("SELECT 1");
    console.log("TiDB Cloud connection verified over TLS.");
  } catch (error) {
    const code = typeof error.code === "string" && /^[A-Z0-9_]+$/.test(error.code) ? error.code : "UNKNOWN";
    console.error("TiDB connection failed (" + code + "). Check the Connect dialog values and network access.");
    process.exitCode = 1;
  } finally {
    connection?.destroy();
  }
}
