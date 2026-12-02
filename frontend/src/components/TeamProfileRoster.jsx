import React, { useState } from "react";
import { formatTeamStat } from "./TeamProfileStats.jsx";
import { PlayerPhoto } from "./NbaVisuals.jsx";
import { rosterFor } from "../features/team-profile.js";
import { navigate } from "../features/nba-view.js";

const columns = [
  ["gamesPlayed", "GP"], ["minutes", "MIN"], ["points", "PPG"], ["rebounds", "RPG"],
  ["assists", "APG"], ["steals", "SPG"], ["blocks", "BPG"], ["fg", "FG%", true], ["three", "3P%", true], ["ft", "FT%", true]
];

export default function TeamProfileRoster({ team }) {
  const [sort, setSort] = useState("points");
  const roster = rosterFor(team.id).sort((a, b) => (b[sort] ?? -Infinity) - (a[sort] ?? -Infinity) || a.name.localeCompare(b.name));
  return (
    <section className="nba-panel team-profile-panel">
      <div className="panel-heading"><h3>Players</h3>
        <div className="control team-profile-control">
          <label htmlFor="team-roster-sort">Sort by</label>
          <select id="team-roster-sort" value={sort} onChange={(event) => setSort(event.target.value)}>
            {columns.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
      </div>
      <p className="muted team-profile-note">Current roster from the saved snapshot. Season averages include games with previous teams.</p>
      <div className="table-wrap box-table-wrap" tabIndex={0} role="region" aria-label={team.name + " player statistics"}>
        <table className="team-box-table team-roster-table">
          <thead><tr><th scope="col">Player</th>{columns.map(([key, label]) => (
            <th scope="col" key={key} aria-sort={sort === key ? "descending" : undefined}>{label}</th>
          ))}</tr></thead>
          <tbody>{roster.map((player) => (
            <tr key={player.id}>
              <th scope="row">
                <button type="button" className="box-player-identity" onClick={() => navigate({ playerName: player.name })}>
                  <PlayerPhoto image={player.image} name={player.name} />
                  <span><strong>{player.name}</strong><small>{[player.jersey != null ? "#" + player.jersey : "", player.position].filter(Boolean).join(" · ")}</small></span>
                </button>
              </th>
              {columns.map(([key, , percent]) => <td key={key}>{key === "gamesPlayed" ? player.gamesPlayed : formatTeamStat(player[key], percent)}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}
