import { adminRoutes } from "./admin/routes.mjs";

const uuid = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const gamePath = new RegExp(`^/api/nba/games/(${uuid})$`, "i");

export function sendJson(response, status, data) {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify(data));
}

export function createApiHandler(feed, store, options) {
  const admin = store && adminRoutes(store, options);
  return async (request, response, path) => {
    if (admin && (path.startsWith("/api/admin/") || path === "/api/site-data")) {
      return admin(request, response, path, sendJson);
    }
    const match = gamePath.exec(path);
    if (path !== "/api/nba/games" && !match) return sendJson(response, 404, { error: "Endpoint not found." });
    if (request.method !== "GET") return sendJson(response, 405, { error: "Method not allowed." });
    try {
      const data = match ? await feed.details(match[1].toLowerCase()) : await feed.schedule();
      return sendJson(response, 200, data);
    } catch (error) {
      return sendJson(response, error.status ?? 502, {
        error: error.status ? error.message : "NBA data is temporarily unavailable."
      });
    }
  };
}
