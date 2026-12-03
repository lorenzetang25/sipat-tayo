import React from "react";
import NbaSearch from "./NbaSearch.jsx";
import { MenuToggle, SiteBrand } from "./NavigationChrome.jsx";

const links = [
  ["home", "⌂", "Home"],
  ["schedule", "▦", "Schedule & Results"],
  ["standings", "≡", "Standings"],
  ["teams", "◇", "Teams"],
  ["players", "♙", "Player Stats"],
  ["bracket", "⌁", "Playoff Bracket"],
  ["predictions", "◎", "Predictions"],
  ["live-nba", "◉", "Live NBA"]
];

export default function SiteHeader() {
  return (
    <header className="site-header">
      <SiteBrand />
      <MenuToggle id="nav-toggle" aria-controls="site-nav" aria-expanded="false" />
      <nav className="nav" id="site-nav" aria-label="Main">
        {links.map(([id, icon, label]) => (
          <button key={id} className={"nav-link" + (id === "home" ? " active" : "")}
            type="button" data-section={id} data-label={label} title={label} aria-current={id === "home" ? "page" : undefined}>
            <span className="nav-icon" aria-hidden="true">{icon}</span><span>{label}</span>
          </button>
        ))}
        <a className="nav-link" href="/admin"><span className="nav-icon" aria-hidden="true">⇥</span><span>Admin Login</span></a>
      </nav>
      <div className="nba-topbar">
        <div className="nba-breadcrumb"><span className="nba-league-tag">NBA</span><span aria-hidden="true">/</span><span id="nav-current">Home</span></div>
        <NbaSearch />
      </div>
    </header>
  );
}
