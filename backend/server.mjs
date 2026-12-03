import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createNbaFeed } from "./nba.mjs";
import { openAdminDatabase } from "./admin/db.mjs";
import { adminRoutes } from "./admin/routes.mjs";

const dist = new URL("../frontend/dist/", import.meta.url);
const types = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8", png: "image/png" };
const uuid = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const gamePath = new RegExp(`^/api/nba/games/(${uuid})$`, "i");

function sendJson(response, status, data) {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify(data));
}

export function makeServer(feed, store, adminOptions) {
  const admin = store && adminRoutes(store, adminOptions);
  return createServer(async (request, response) => {
    const path = request.url.split("?")[0];
    if (admin && (path.startsWith("/api/admin/") || path === "/api/site-data")) {
      return admin(request, response, path, sendJson);
    }
    if (request.method !== "GET") {
      return sendJson(response, 405, { error: "Method not allowed." });
    }

    const match = gamePath.exec(path);
    if (path === "/api/nba/games" || match) {
      try {
        const data = match ? await feed.details(match[1].toLowerCase()) : await feed.schedule();
        return sendJson(response, 200, data);
      } catch (error) {
        return sendJson(response, error.status ?? 502, {
          error: error.status ? error.message : "NBA data is temporarily unavailable."
        });
      }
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
