import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createNbaFeed } from "./nba.mjs";
import { openAdminDatabase } from "./admin/db.mjs";
import { createApiHandler, sendJson } from "./api-handler.mjs";

const dist = new URL("../frontend/dist/", import.meta.url);
const types = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8", png: "image/png" };
export function makeServer(feed, store, adminOptions) {
  const api = createApiHandler(feed, store, adminOptions);
  return createServer(async (request, response) => {
    const path = request.url.split("?")[0];
    if (path.startsWith("/api/")) return api(request, response, path);
    if (request.method !== "GET") {
      return sendJson(response, 405, { error: "Method not allowed." });
    }

    const file = ["/", "/index.html", "/admin"].includes(path) ? "index.html" : path.slice(1);
    if (file !== "index.html" && !/^assets\/[\w.-]+\.(css|js|png)$/.test(file) &&
      !/^game-data\/\d{10}\.json$/.test(file)) {
      return sendJson(response, 404, { error: "Page not found." });
    }
    try {
      const content = await readFile(new URL(file, dist));
      response.writeHead(200, { "Content-Type": types[file.split(".").at(-1)] });
      response.end(content);
    } catch {
      sendJson(response, 404, { error: "Frontend build is missing. Run npm run build in frontend." });
    }
  });
}

if (import.meta.main) {
  const { SPORTRADAR_API_KEY: apiKey, SPORTRADAR_ACCESS_LEVEL: accessLevel = "trial" } = process.env;
  if (!["trial", "production"].includes(accessLevel)) throw new Error("Invalid Sportradar access level.");
  const port = Number(process.env.PORT ?? 3001);
  const host = process.env.HOST ?? "127.0.0.1";
  const driver = process.env.ADMIN_DB_DRIVER ?? "sqlite";
  if (!["sqlite", "tidb"].includes(driver)) throw new Error("ADMIN_DB_DRIVER must be sqlite or tidb.");
  const store = driver === "tidb" ? await (await import("./admin/tidb-store.mjs")).openTiDBAdminDatabase() :
    openAdminDatabase(process.env.ADMIN_DB_PATH ?? new URL("./admin.sqlite", import.meta.url));
  const origin = process.env.ADMIN_ORIGIN || process.env.RENDER_EXTERNAL_URL;
  const server = makeServer(createNbaFeed({ apiKey, accessLevel }), store, { origin, secure: origin?.startsWith("https://") });
  server.listen(port, host, () => {
    const urlHost = host.includes(":") ? `[${host}]` : host;
    console.log(`Open SIPAT TAYO at http://${urlHost}:${server.address().port}`);
  });
}
