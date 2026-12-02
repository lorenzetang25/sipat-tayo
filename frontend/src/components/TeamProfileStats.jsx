import React, { useState } from "react";
import { teams } from "../data/basketball.js";
import { leagueStats, rankValue, splitOptions, teamStatGroups } from "../features/team-profile.js";

export function formatTeamStat(value, percent = false) {
  if (!Number.isFinite(value)) return "—";
  return percent ? (value * 100).toFixed(1) + "%" : value.toFixed(1);
}

export default function TeamProfileStats({ team }) {
  const [split, setSplit] = useState("season");
  const [showSplits, setShowSplits] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [compareId, setCompareId] = useState("");
  const league = leagueStats(split);
  const records = [...league.values()];
  const ours = league.get(team.id);
  const theirs = showCompare ? league.get(Number(compareId)) : undefined;
  const opponent = teams.find((entry) => entry.id === Number(compareId));

  function statValue(stats, key, kind) {
    const rank = rankValue(stats[key], records.map((record) => record[key]), kind?.includes("lower"));
    return <><strong>{formatTeamStat(stats[key], kind?.includes("percent"))}</strong>
      <small className="team-stat-rank">{rank ? "NBA #" + rank : "Unranked"}</small></>;
  }

  return (
    <section className="nba-panel team-profile-panel">
      <div className="panel-heading"><h3>Team Statistics</h3>
        <button type="button" className="nba-text-button" aria-expanded={showCompare}
          onClick={() => setShowCompare(!showCompare)}>Compare</button></div>
      {showCompare && <div className="control team-profile-control">
        <label htmlFor="team-compare">Compare with</label>
        <select id="team-compare" value={compareId} onChange={(event) => setCompareId(event.target.value)}>
          <option value="">Choose a team</option>
          {teams.filter((entry) => entry.id !== team.id).map((entry) =>
            <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </select>
      </div>}
      <p className="muted team-profile-note">{splitOptions.find(([key]) => key === split)[1]} · {team.abbreviation} {ours.count} games
        {theirs && " · " + opponent.abbreviation + " " + theirs.count + " games"}</p>
      {teamStatGroups.map(([label, columns]) => (
        <div key={label} className="team-stat-group">
          <h4>{label}</h4>
          <div className="team-stat-scroll" tabIndex={0} role="region" aria-label={label + " statistics"}>
            <div className="team-stat-grid">
              {columns.map(([key, name, kind]) => (
                <div key={key} className="team-stat">
                  <small>{name}</small>
                  {theirs && <small>{team.abbreviation}</small>}
                  {statValue(ours, key, kind)}
                  {theirs && <div className="team-stat-opponent"><small>{opponent.abbreviation}</small>{statValue(theirs, key, kind)}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
      <button className="league-btn active team-splits-button" type="button" aria-expanded={showSplits}
        onClick={() => setShowSplits(!showSplits)}>Splits</button>
      {showSplits && <div className="nba-segments" role="group" aria-label="Team stat splits">
        {splitOptions.map(([key, label]) => <button key={key} type="button" aria-pressed={split === key}
          onClick={() => setSplit(key)}>{label}</button>)}
      </div>}
    </section>
  );
}
