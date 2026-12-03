import { createAuth } from "./auth.mjs";

const resources = /^\/api\/admin\/(teams|players|games)(?:\/([\w-]+))?$/;
const bad = (status, message) => Object.assign(new Error(message), { status });

async function readJson(request) {
  const type = request.headers["content-type"]?.split(";")[0];
  if (type !== "application/json") throw bad(415, "Send a JSON request.");
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 32_768) throw bad(413, "Request too large.");
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
    return data;
  } catch {
    throw bad(400, "Invalid JSON request.");
  }
}

export function adminRoutes(store, { secure = false, origin } = {}) {
  const auth = createAuth(store.db, secure);

  return async function route(request, response, path, sendJson) {
    try {
      const method = request.method;
      if (path === "/api/site-data" && method === "GET") return sendJson(response, 200, store.publicChanges());

      if (method !== "GET") {
        const expected = origin ?? `${secure ? "https" : "http"}://${request.headers.host}`;
        if (request.headers.origin !== expected || request.headers["sec-fetch-site"] === "cross-site") {
          throw bad(403, "Request origin is not allowed.");
        }
      }

      if (path === "/api/admin/login" && method === "POST") {
        const account = auth.login(request, response, await readJson(request));
        if (!account) throw bad(401, "Incorrect username or password.");
        return sendJson(response, 200, { authenticated: true, account });
      }

      const account = auth.currentAccount(request);
      if (!account) throw bad(401, "Sign in to continue.");
      if (path === "/api/admin/session" && method === "GET") return sendJson(response, 200, { authenticated: true, account });
      if (path === "/api/admin/logout" && method === "POST") {
        auth.logout(request, response);
        return sendJson(response, 200, { authenticated: false });
      }
      if (path === "/api/admin/account" && method === "PUT") {
        auth.updateAccount(response, await readJson(request));
        return sendJson(response, 200, { authenticated: false });
      }
      if (account.mustChangePassword) throw bad(403, "Change the temporary password in Account Settings first.");
      if (path === "/api/admin/overview" && method === "GET") {
        const games = store.list("games");
        return sendJson(response, 200, { counts: {
          "Total teams": store.list("teams").length, "Total players": store.list("players").length, "Total games": games.length,
          "Upcoming games": games.filter((game) => game.status === "upcoming" && Date.parse(game.tipoff) >= Date.now()).length,
          "Completed games": games.filter((game) => game.status === "final").length
        }, activity: store.activity() });
      }
      if (path === "/api/admin/standings" && method === "GET") return sendJson(response, 200, store.standings());

      const match = resources.exec(path);
      if (!match) throw bad(404, "Admin endpoint not found.");
      const [, entity, key] = match;
      const id = key == null || entity === "games" ? key : Number(key);
      if (id != null && entity !== "games" && !Number.isSafeInteger(id)) throw bad(400, "Invalid record ID.");
      if (method === "GET") {
        const data = id == null ? store.list(entity) : store.get(entity, id);
        if (!data) throw bad(404, "Record not found.");
        return sendJson(response, 200, data);
      }
      if ((method === "POST" && id == null) || (method === "PUT" && id != null)) {
        return sendJson(response, method === "POST" ? 201 : 200, store.save(entity, id, await readJson(request)));
      }
      if (method === "DELETE" && id != null) {
        store.remove(entity, id);
        return sendJson(response, 200, { deleted: true });
      }
      throw bad(405, "Method not allowed.");
    } catch (error) {
      if (error.status) return sendJson(response, error.status, { error: error.message });
      if (/FOREIGN KEY/.test(error.message)) return sendJson(response, 409, { error: "This team is referenced by players or games." });
      if (/UNIQUE constraint/.test(error.message)) return sendJson(response, 409, { error: "A record with those details already exists." });
      console.error("Admin request failed", error.code ?? error.name);
      return sendJson(response, 500, { error: "The request could not be completed." });
    }
  };
}
