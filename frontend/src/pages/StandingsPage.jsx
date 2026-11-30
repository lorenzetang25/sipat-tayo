import React from "react";

export default function StandingsPage() {
  return (
    <section id="standings" className="section">
      <h2 className="section-title" id="standings-title">Team Standings</h2>

      <div className="table-wrap" tabIndex="0" role="region" aria-labelledby="standings-title">
        <table>
          <thead>
            <tr>
              <th className="num">Conf. Rank</th>
              <th>Team</th>
              <th className="num">W</th>
              <th className="num">L</th>
              <th className="num">Win %</th>
              <th className="num">Conference</th>
            </tr>
          </thead>
          <tbody id="standings-body"></tbody>
        </table>
      </div>
      <p className="muted">Teams are listed in NBA conference rank order. Select a team to view its arena, division, and roster.</p>
    </section>
  );
}
