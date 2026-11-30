import React from "react";

export default function TeamProfilePage() {
  return (
    <section id="team-profile" className="section" aria-labelledby="team-profile-title">
      <button className="league-btn" type="button" data-section="standings">Back to Standings</button>
      <h2 className="section-title team-identity" id="team-profile-title" tabIndex="-1"></h2>
      <p id="team-profile-details"></p>

      <h3 className="section-title" id="team-roster-title">Roster</h3>
      <div className="table-wrap" tabIndex="0" role="region" aria-labelledby="team-roster-title">
        <table aria-labelledby="team-roster-title">
          <thead>
            <tr>
              <th>Player</th>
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
          <tbody id="team-roster-body"></tbody>
        </table>
      </div>
      <p className="muted">Season averages include games played for previous teams. A dash means unavailable.</p>
    </section>
  );
}
