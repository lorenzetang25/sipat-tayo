import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const cookieName = "sipat_admin";
const sessionSeconds = 8 * 60 * 60;
const digest = (value) => createHash("sha256").update(value).digest("hex");
const failure = (status, message) => Object.assign(new Error(message), { status });

function passwordMatches(password, stored) {
  if (typeof password !== "string" || password.length > 256) return false;
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, "hex"));
}

export function createAuth(db, secure) {
  const account = db.prepare("SELECT username,password_hash,role,must_change_password FROM admin_account WHERE id = 1");
  const session = db.prepare("SELECT 1 FROM admin_sessions WHERE token_hash = ? AND expires > ?");
  const revoke = db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?");
  const clearExpired = db.prepare("DELETE FROM admin_sessions WHERE expires <= ?");
  const insert = db.prepare("INSERT INTO admin_sessions VALUES (?,?)");
  const token = (request) => /(?:^|;\s*)sipat_admin=([a-f0-9]{64})(?:;|$)/.exec(request.headers.cookie ?? "")?.[1];
  const cookie = (value, seconds) => `${cookieName}=${value}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure ? "; Secure" : ""}`;
  let failures = 0;
  let windowEnd = 0;
  const localRequest = (request) => !secure &&
    /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(request.headers.host ?? "") &&
    ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(request.socket.remoteAddress);
  const profile = (admin) => ({ username: admin.username, role: admin.role,
    mustChangePassword: Boolean(admin.must_change_password) });

  return {
    async currentAccount(request) {
      const value = token(request);
      if (!value || !(await session.get(digest(value), Date.now()))) return null;
      const admin = await account.get();
      if (admin?.role !== "Administrator" || (admin.must_change_password && !localRequest(request))) return null;
      return profile(admin);
    },
    async login(request, response, { username, password }) {
      if (Date.now() >= windowEnd) {
        failures = 0;
        windowEnd = Date.now() + 60_000;
      }
      if (failures >= 8) throw Object.assign(new Error("Too many attempts. Try again in a minute."), { status: 429 });
      const admin = await account.get();
      if (!admin) throw Object.assign(new Error("The administrator account has not been configured."), { status: 503 });
      if (typeof username !== "string" || typeof password !== "string" || username.length > 80 || password.length > 256) {
        failures++;
        return false;
      }
      const valid = passwordMatches(password, admin.password_hash);
      if (!valid || username !== admin.username) {
        failures++;
        return false;
      }
      if (admin.role !== "Administrator" || (admin.must_change_password && !localRequest(request))) {
        throw failure(403, "Change the temporary password on localhost before using public admin access.");
      }
      failures = 0;
      const previous = token(request);
      const value = randomBytes(32).toString("hex");
      const expires = Date.now() + sessionSeconds * 1000;
      if (db.issueSession) {
        if (!(await db.issueSession(previous && digest(previous), digest(value), expires, admin))) return false;
      } else {
        if (previous) revoke.run(digest(previous));
        clearExpired.run(Date.now());
        insert.run(digest(value), expires);
      }
      response.setHeader("Set-Cookie", cookie(value, sessionSeconds));
      return profile(admin);
    },
    async updateAccount(response, { username, currentPassword, newPassword }) {
      const admin = await account.get();
      if (!passwordMatches(currentPassword, admin.password_hash)) throw failure(400, "Current password is incorrect.");
      const password = newPassword === "" || newPassword == null ? undefined : newPassword;
      if (admin.must_change_password && !password) throw failure(400, "Choose a new password.");
      if (password !== undefined && passwordMatches(password, admin.password_hash)) {
        throw failure(400, "Choose a different password.");
      }
      if (db.updateAccount) {
        const validated = validateAccount(username, password, false);
        await db.updateAccount(admin, validated, password === undefined ? null : hashPassword(password));
      } else {
        saveAccount(db, username, password, false);
      }
      response.setHeader("Set-Cookie", cookie("", 0));
    },
    async logout(request, response) {
      const value = token(request);
      if (value) await revoke.run(digest(value));
      response.setHeader("Set-Cookie", cookie("", 0));
    }
  };
}

function validateAccount(username, password, temporary) {
  username = typeof username === "string" ? username.trim() : "";
  if (!username || username.length > 80) throw failure(400, "Enter a username of 1 to 80 characters.");
  const minimum = temporary ? 8 : 12;
  if (password !== undefined && (typeof password !== "string" || password.length < minimum || password.length > 256)) {
    throw failure(400, "Enter a password between " + minimum + " and 256 characters.");
  }
  return username;
}

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}

function saveAccount(db, username, password, temporary, initialOnly = false) {
  username = validateAccount(username, password, temporary);
  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = db.prepare("SELECT password_hash FROM admin_account WHERE id = 1").get();
    if (initialOnly && existing) {
      db.exec("COMMIT");
      return false;
    }
    const hash = password === undefined ? existing?.password_hash : hashPassword(password);
    const now = new Date().toISOString();
    db.prepare(`INSERT INTO admin_account (id,username,password_hash,role,created_at,updated_at,must_change_password)
      VALUES (1,?,?,'Administrator',?,?,?) ON CONFLICT(id) DO UPDATE SET
      username=excluded.username,password_hash=excluded.password_hash,updated_at=excluded.updated_at,
      must_change_password=excluded.must_change_password`).run(username, hash, now, now, Number(temporary));
    db.exec("DELETE FROM admin_sessions; COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function setAdminAccount(db, username, password, { initial = false } = {}) {
  if (typeof password !== "string") throw failure(400, "Provide a password.");
  return saveAccount(db, username, password, initial, initial);
}

export async function resetCloudAdminAccount(db, username, password, { initial = false } = {}) {
  const account = await db.prepare("SELECT username,password_hash FROM admin_account WHERE id = 1").get();
  if (!account) throw new Error("Create the first administrator in SQLite before migrating.");
  if (initial) return false;
  if (typeof password !== "string") throw failure(400, "Provide a password.");
  return db.updateAccount(account, validateAccount(username, password, false), hashPassword(password)).then(() => true);
}
