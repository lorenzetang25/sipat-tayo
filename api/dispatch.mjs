import { createApiHandler, sendJson } from "../backend/api-handler.mjs";
import { createNbaFeed } from "../backend/nba.mjs";
import { openTiDBAdminDatabase } from "../backend/admin/tidb-store.mjs";

const feed = createNbaFeed({
  apiKey: process.env.SPORTRADAR_API_KEY,
  accessLevel: process.env.SPORTRADAR_ACCESS_LEVEL || "trial"
});
const nba = createApiHandler(feed);
const productionOrigin = "https://sipat-tayo-frontend.vercel.app";
let admin;

function getAdmin() {
  admin ??= openTiDBAdminDatabase().then((store) => {
    const hostname = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    const origin = process.env.ADMIN_ORIGIN || (hostname && "https://" + hostname);
    return createApiHandler(feed, store, { origin: origin || productionOrigin, additionalOrigins: [productionOrigin], secure: true });
  }).catch((error) => {
    admin = undefined;
    throw error;
  });
  return admin;
}

export default {
  async fetch(webRequest) {
    const url = new URL(webRequest.url);
    const path = url.pathname === "/api/dispatch" ? "/api/" + (url.searchParams.get("endpoint") ?? "") : url.pathname;
    const headers = new Headers();
    let result;
    let status;
    const request = {
      method: webRequest.method,
      headers: Object.fromEntries(webRequest.headers),
      socket: {},
      async *[Symbol.asyncIterator]() {
        if (webRequest.body) {
          for await (const bytes of webRequest.body) yield Buffer.from(bytes);
        }
      }
    };
    const response = {
      setHeader(name, value) { headers.set(name, value); },
      writeHead(code, values) {
        status = code;
        for (const [name, value] of Object.entries(values)) headers.set(name, value);
      },
      end(body) { result = new Response(body, { status, headers }); }
    };
    try {
      const usesDatabase = path === "/api/site-data" || path.startsWith("/api/admin/");
      const handle = usesDatabase ? await getAdmin() : nba;
      await handle(request, response, path);
    } catch (error) {
      const message = String(error.message ?? "");
      const category = /(?:ip address|ip access list|allowlist|whitelist|firewall).*(?:not allowed|denied|blocked|not in)|(?:not allowed|denied|blocked).*(?:ip address|allowlist|whitelist|firewall)/i.test(message)
        ? "TIDB_IP_BLOCKED"
        : /access denied|authentication failed/i.test(message) ? "TIDB_AUTH_REJECTED"
          : /unknown database/i.test(message) ? "TIDB_DATABASE_NOT_FOUND"
            : error.code ?? error.name;
      console.error("Vercel API request failed", category, Number.isInteger(error.errno) ? error.errno : "");
      sendJson(response, 503, { error: "The backend is temporarily unavailable." });
    }
    return result;
  }
};
