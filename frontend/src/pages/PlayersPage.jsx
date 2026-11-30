import React from "react";

export default function PlayersPage() {
  return (
    <section id="players" className="section">
      <h2 className="section-title" id="players-title">Player Statistics</h2>

      <button className="league-btn" id="add-player" type="button">Add Local Player</button>
      <form className="panel player-form" id="player-form" aria-labelledby="player-form-title" hidden>
        <h3 id="player-form-title">Add Player</h3>
        <div className="controls">
          <div className="control">
            <label htmlFor="edit-name">Player name</label>
            <input id="edit-name" required maxLength="100" />
          </div>
          <div className="control">
            <label htmlFor="edit-team">Team</label>
            <select id="edit-team" required></select>
          </div>
          <div className="control">
            <label htmlFor="edit-points">Points per game</label>
            <input id="edit-points" type="number" min="0" step="any" required />
          </div>
          <div className="control">
            <label htmlFor="edit-rebounds">Rebounds per game</label>
            <input id="edit-rebounds" type="number" min="0" step="any" required />
          </div>
          <div className="control">
            <label htmlFor="edit-assists">Assists per game</label>
            <input id="edit-assists" type="number" min="0" step="any" required />
          </div>
        </div>
        <button className="league-btn active" type="submit">Save Player</button>
        <button className="league-btn" id="cancel-player" type="button">Cancel</button>
      </form>
      <p className="muted" id="player-status" role="status"></p>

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
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="players-body"></tbody>
        </table>
      </div>
      <p className="muted">Season averages include games played for previous teams. A dash means unavailable. Local players are saved separately from official rosters.</p>
    </section>
  );
}
