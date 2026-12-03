import React from "react";

export default function PlayersPage() {
  return (
    <section id="players" className="section">
      <h2 className="section-title" id="players-title">Player Statistics</h2>

      <div className="controls">
        <div className="control">
          <label htmlFor="player-search">Search player</label>
          <input type="text" id="player-search" placeholder="Type a name..." />
        </div>
        <div className="control">
          <label htmlFor="team-filter">Team</label>
          <select id="team-filter"></select>
        </div>
        <div className="control">
          <label htmlFor="sort-by">Sort by</label>
          <select id="sort-by">
            <option value="points">Points (high to low)</option>
            <option value="rebounds">Rebounds (high to low)</option>
            <option value="assists">Assists (high to low)</option>
            <option value="name">Name (A to Z)</option>
          </select>
        </div>
      </div>

      <p className="muted" id="player-count"></p>

      <div className="table-wrap" tabIndex="0" role="region" aria-labelledby="players-title">
        <table>
          <thead>
            <tr>
              <th>Player</th>
              <th>Team</th>
              <th>Jersey</th>
              <th>Position</th>
              <th>GP</th>
              <th>PPG</th>
              <th>RPG</th>
              <th>APG</th>
              <th>SPG</th>
              <th>BPG</th>
            </tr>
          </thead>
          <tbody id="players-body"></tbody>
        </table>
      </div>
      <p className="muted">Season averages include games played for previous teams. A dash means unavailable. Previously saved browser-only players are labeled local.</p>
    </section>
  );
}
