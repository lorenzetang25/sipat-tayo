import React, { useState } from "react";
import { TeamMark } from "../components/NbaVisuals.jsx";
import { standingsSnapshot } from "../data/standings.js";
import { navigate, teamById } from "../features/nba-view.js";

const conferences = [["East", "Eastern"], ["West", "Western"]];

export default function StandingsPage() {
  const [conference, setConference] = useState("East");
  const rows = standingsSnapshot.rows.filter((row) => teamById.get(row.teamId)?.conference === conference)
    .sort((a, b) => a.rank - b.rank);

  return (
    <section id="standings" className="section" aria-labelledby="standings-title">
      <h2 className="section-title" id="standings-title">Team Standings · {standingsSnapshot.season.replace("-", "–")}</h2>
      <div className="schedule-tabs" role="group" aria-label="NBA conference">
        {conferences.map(([id, name]) => (
          <button key={id} type="button" className={id === conference ? "league-btn active" : "league-btn"}
            aria-pressed={id === conference} aria-controls="standings-table" onClick={() => setConference(id)}>{name}</button>
        ))}
      </div>
      <div className="table-wrap" id="standings-table" tabIndex={0} role="region" aria-labelledby="standings-title">
        <table>
          <colgroup>
            <col className="standings-rank" />
            <col />
            <col className="standings-record" span={2} />
            <col className="standings-percentage" />
            <col className="standings-conference" />
          </colgroup>
          <thead>
            <tr>
              <th className="num" scope="col">Conf. Rank</th>
              <th scope="col">Team</th>
              <th className="num" scope="col">W</th>
              <th className="num" scope="col">L</th>
              <th className="num" scope="col">Win %</th>
              <th className="num" scope="col">Conference</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const team = teamById.get(row.teamId);
              return (
                <tr key={team.id} className={row.rank === 1 ? "leader" : undefined}>
                  <td className="num">{row.rank}</td>
                  <td>
                    <button type="button" className="team-identity team-link"
                      onClick={(event) => navigate({ teamId: team.id, trigger: event.currentTarget })}>
                      <TeamMark team={team} />
                      <span>{team.name}</span>
                    </button>
                  </td>
                  <td className="num">{row.wins}</td>
                  <td className="num">{row.losses}</td>
                  <td className="num">{(row.winPct * 100).toFixed(1)}%</td>
                  <td className="num">{team.conference}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted">Updated <time dateTime={standingsSnapshot.updated}>{standingsSnapshot.updated}</time></p>
    </section>
  );
}
