import React from "react";

export default function HomePage() {
  return (
    <section id="home" className="section active">
      <div className="hero">
        <h1>Basketball Stats, Standings, and Playoffs</h1>
        <p>Check NBA games, player stats, standings, and the playoff bracket.</p>
      </div>

      <div className="cards">
        <div className="card">
          <h3>Leagues</h3>
          <p className="big-number" id="count-leagues">0</p>
        </div>
        <div className="card">
          <h3>Teams</h3>
          <p className="big-number" id="count-teams">0</p>
        </div>
        <div className="card">
          <h3>Players</h3>
          <p className="big-number" id="count-players">0</p>
        </div>
      </div>

      <div className="home-games">
        <h2 className="section-title">Schedule &amp; Results</h2>
        <p className="muted schedule-note">Times are in Philippine time (PHT).</p>
        <div className="cards">
          <section className="card">
            <h3>Next Game</h3>
            <div id="next-game"></div>
            <button className="league-btn game-link" type="button" data-section="schedule" data-schedule-tab="upcoming">View Full Schedule</button>
          </section>
          <section className="card">
            <h3>Latest Result</h3>
            <div id="latest-result"></div>
            <button className="league-btn game-link" type="button" data-section="schedule" data-schedule-tab="final">View All Results</button>
          </section>
        </div>
      </div>

      <h2 className="section-title">Quick Links</h2>
      <div className="cards">
        <button className="card link-card" data-section="players">
          <h3>Player Statistics</h3>
          <p>Search, filter, and sort players.</p>
        </button>
        <button className="card link-card" data-section="standings">
          <h3>Team Standings</h3>
          <p>See wins, losses, and rankings.</p>
        </button>
        <button className="card link-card" data-section="bracket">
          <h3>Playoff Bracket</h3>
          <p>Follow the road to the championship.</p>
        </button>
      </div>

      <h2 className="section-title" id="leaders-title">League Leaders</h2>
      <ol className="cards leaders-list" id="league-leaders" aria-labelledby="leaders-title"></ol>
      <button className="league-btn" type="button" data-section="players">View All Players</button>

      <h2 className="section-title" id="league-title">League Overview</h2>
      <div className="cards">
        <div className="panel">
          <h3>Teams</h3>
          <ul className="plain-list" id="league-teams"></ul>
        </div>
        <div className="panel">
          <h3>Players</h3>
          <ul className="plain-list" id="league-players"></ul>
        </div>
      </div>
    </section>
  );
}
