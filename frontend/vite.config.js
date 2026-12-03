import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: "nba-season-data", test: /nba-2026-27\.json$/ }]
        }
      }
    }
  },
  server: {
    proxy: {
      "/api/nba": "http://127.0.0.1:3001",
      "/api/admin": "http://127.0.0.1:3001",
      "/api/site-data": "http://127.0.0.1:3001"
    }
  }
});
