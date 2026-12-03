import { readFile } from "node:fs/promises";
import { createPool } from "mysql2/promise";

export async function tidbPool(database = process.env.TIDB_DATABASE) {
  const { TIDB_HOST: host, TIDB_USER: user, TIDB_PASSWORD: password, TIDB_CA_PATH: caPath } = process.env;
  if (!host || !user || !password) throw new Error("Fill in the TiDB connection settings in backend/.env.");
  return createPool({
    host, user, password, database, port: Number(process.env.TIDB_PORT || 4000),
    connectionLimit: 5, connectTimeout: 10000,
    ssl: { minVersion: "TLSv1.2", verifyIdentity: true, rejectUnauthorized: true,
      ca: caPath ? await readFile(caPath) : undefined }
  });
}
