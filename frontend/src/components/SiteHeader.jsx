import React from "react";

export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="logo">SIPAT <span>TAYO</span> 🏀</div>
      <button className="nav-toggle" id="nav-toggle" type="button" aria-controls="site-nav" aria-expanded="false">
        <span aria-hidden="true">&#9776;</span> Menu <span id="nav-current">· Home</span>
      </button>
      <nav className="nav" id="site-nav" aria-label="Main">
        <button className="nav-link active" data-section="home" aria-current="page">Home</button>
        <button className="nav-link" data-section="players">Players</button>
        <button className="nav-link" data-section="standings">Standings</button>
        <button className="nav-link" data-section="bracket">Playoffs</button>
        <button className="nav-link" type="button" data-section="schedule">Schedule &amp; Results</button>
        <button className="nav-link" type="button" data-section="live-nba">Live NBA</button>
      </nav>
    </header>
  );
}
