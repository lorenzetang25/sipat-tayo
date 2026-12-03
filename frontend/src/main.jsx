import React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { loadSiteData } from "./data/site-data.js";
import "./assets/style.css";
import "./assets/nba-dashboard.css";
import "./assets/game-details.css";
import "./assets/team-profile.css";
import "./assets/player-rankings.css";
import "./admin/admin.css";

const root = createRoot(document.getElementById("root"));

async function start() {
  if (window.location.pathname === "/admin") {
    const { default: AdminApp } = await import("./admin/AdminApp.jsx");
    root.render(<AdminApp />);
    return;
  }

  await loadSiteData();
  const { default: App } = await import("./App.jsx");
  // Mount the page markup before the dashboard attaches its event handlers.
  flushSync(() => root.render(<App />));
  await import("./features/dashboard.js");
}

start();
