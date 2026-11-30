import React from "react";
import { lastUpdated, nba } from "../data/nba-season.js";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>SIPAT TAYO &copy; 2026 · {nba.season} NBA data snapshot · Last updated <time dateTime={lastUpdated}>{lastUpdated}</time></p>
      <p><a href="https://www.nba.com/teams">NBA team profiles</a> · <a href="https://www.nba.com/schedule">NBA schedule and box scores</a></p>
    </footer>
  );
}
