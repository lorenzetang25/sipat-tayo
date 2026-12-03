import { openAdminDatabase } from "./db.mjs";
import { setAdminAccount } from "./auth.mjs";

const store = openAdminDatabase(process.env.ADMIN_DB_PATH ?? new URL("../admin.sqlite", import.meta.url));
try {
  const initial = process.argv.includes("--initial");
  const created = setAdminAccount(store.db, process.env.ADMIN_USERNAME, process.env.ADMIN_PASSWORD, { initial });
  console.log(!created ? "An administrator already exists. Initial setup left it unchanged." :
    initial ? "Temporary administrator created. Sign in locally to change the password." :
    "Administrator account saved. Previous sessions were signed out.");
} finally {
  store.close();
}
