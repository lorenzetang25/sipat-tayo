import React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./assets/style.css";
import "./assets/nba-dashboard.css";
import "./assets/game-details.css";
import "./assets/team-profile.css";
import "./assets/player-rankings.css";

const root = createRoot(document.getElementById("root"));

// Mount the page markup before the existing dashboard attaches its event handlers.
flushSync(() => root.render(<App />));
import("./features/dashboard.js");
