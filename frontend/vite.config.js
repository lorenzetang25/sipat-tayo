import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: {
    proxy: { "/api/nba": "http://127.0.0.1:3001" }
  }
});
