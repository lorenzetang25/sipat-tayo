import React from "react";
import { playerImage } from "../data/basketball.js";
import { standingsSnapshot } from "../data/standings.js";
import { useArchivedBox } from "../features/nba-archive.js";
import { navigate, dateKey } from "../features/nba-view.js";
import { archivedGameIds, leagueStats, rosterFor, schedulesByTeam, seasonStatsFor } from "../features/team-profile.js";
import { PlayerPhoto, TeamMark } from "./NbaVisuals.jsx";
import { formatTeamStat } from "./TeamProfileStats.jsx";

const timeFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" });
const columns = [
  ["gamesPlayed", "GP"], ["minutes", "MPG"], ["points", "PPG"], ["rebounds", "RPG"],
  ["assists", "APG"], ["steals", "SPG"], ["blocks", "BPG"], ["fg", "FG%", true], ["three", "3P%", true], ["ft", "FT%", true]
];

export function usePregameTeam(team, game, providerSide, report, providerRoster, enabled) {
  const tipoff = Date.parse(game.tipoff);
  const canProject = enabled && game.status === "upcoming" && tipoff > Date.now() && tipoff - Date.now() <= 36 * 3600000;
  const prior = canProject ? schedulesByTeam.get(team.id)?.find(({ game: candidate }) =>
    archivedGameIds.has(candidate.id) && Date.parse(candidate.tipoff) < tipoff &&
    tipoff - Date.parse(candidate.tipoff) <= 14 * 86400000) : null;
  const { box } = useArchivedBox(prior?.game);
  const previousStarters = (prior?.home ? box?.home : box?.away)?.players.filter((player) => player.starter) ?? [];
  const injuryById = new Map(report.filter((player) => player.teamId === team.id).map((player) => [player.id, player]));
  const providerById = new Map((providerSide?.players ?? []).map((player) => [player.id, player]));
  const savedRoster = rosterFor(team.id);
  const roster = new Map((providerRoster?.length ? providerRoster.map(seasonStatsFor) : savedRoster).map((player) => [player.id, player]));
  for (const player of providerById.values()) {
    const saved = roster.get(player.id);
    roster.set(player.id, { ...seasonStatsFor({ id: player.id, name: player.name }), ...saved,
      image: saved?.image ?? playerImage(player.id), jersey: player.jersey ?? saved?.jersey, position: player.position ?? saved?.position });
  }
  function status(id) {
    const reported = injuryById.get(id)?.status;
    const official = providerById.get(id)?.availability;
    if (reported === "Out" || official === "Out" || roster.get(id)?.availability === "Out") return "Out";
    return reported && reported !== "Unknown" ? reported : official ?? "Unknown";
  }
  const rows = [...roster.values()].map((player) => ({ ...player, availability: status(player.id) }))
    .sort((a, b) => (b.minutes ?? 0) - (a.minutes ?? 0) || a.name.localeCompare(b.name));
  const confirmed = [...providerById.values()].filter((player) => player.starter && status(player.id) !== "Out");
  const projected = previousStarters.filter((player) => roster.has(player.id) &&
    !["Out", "Doubtful"].includes(status(player.id)));
  const lineup = confirmed.length === 5 ? "Confirmed Lineup" : projected.length === 5 ? "Projected Lineup" : "Lineup Pending";
  const chosen = confirmed.length === 5 ? confirmed : projected.length === 5 ? projected : [];
  const starters = chosen.map((player) => ({
    ...roster.get(player.id), position: player.position ?? roster.get(player.id).position, availability: status(player.id)
  }));
  const remaining = rows.filter((player) => !starters.some((starter) => starter.id === player.id));
  const injuries = [...injuryById.values()];
  for (const player of providerById.values()) {
    if (player.availability === "Out" && !injuryById.has(player.id)) {
      injuries.push({ id: player.id, name: player.name, status: "Out", description: player.reason });
    }
  }
  for (const player of rows) {
    if (player.availability === "Out" && !injuries.some((entry) => entry.id === player.id)) {
      injuries.push({ id: player.id, name: player.name, status: "Out" });
    }
  }
  return { team, lineup, starters, injuries, projectionDate: lineup === "Projected Lineup" ? dateKey(prior.game.tipoff) : null,
    available: remaining.filter((player) => player.availability === "Available"),
    unconfirmed: remaining.filter((player) => !["Out", "Available"].includes(player.availability)) };
}

function Badge({ status }) {
  return <span className={"availability-badge status-" + status.toLowerCase()}>{status}</span>;
}

function PregamePlayer({ player }) {
  return <button type="button" className="box-player-identity" onClick={() => navigate({ playerId: player.id, playerName: player.name })}>
    <PlayerPhoto image={player.image ?? playerImage(player.id)} name={player.name} />
    <span><strong>{player.name}</strong><small>{[player.jersey != null ? "#" + player.jersey : "", player.position].filter(Boolean).join(" · ")}</small></span>
  </button>;
}

function Lineup({ data, showStats = false }) {
  return <section className="pregame-lineup">
    <h4><TeamMark team={data.team} /> {data.team.name}</h4>
    <p className="pregame-lineup-label">{data.lineup}</p>
    {data.projectionDate && <p className="muted">Based on the last archived starting five ({data.projectionDate}).</p>}
    {!data.starters.length && <p className="muted">A reliable starting five is unavailable.</p>}
    {data.starters.map((player) => <div className="pregame-player-row" key={player.id}>
      <div><PregamePlayer player={player} />
        {showStats && <small className="muted pregame-stat-caption">{formatTeamStat(player.points)} PPG · {formatTeamStat(player.rebounds)} RPG · {formatTeamStat(player.assists)} APG</small>}
      </div><Badge status={player.availability} />
    </div>)}
  </section>;
}

function Injuries({ data, updatedAt }) {
  return <section className="pregame-injuries">
    <h4>{data.team.abbreviation} Injury Report</h4>
    <p className="muted">{updatedAt ? "Feed checked " + timeFormat.format(new Date(updatedAt)) + " PHT" : "No verified report timestamp available."}
      {" "}<a href="https://www.nba.com/players/injury-report">NBA injury reports</a></p>
    {!data.injuries.length && <p className="muted">No reported injuries or availability updates are available here.</p>}
    {data.injuries.map((player) => <div className="pregame-player-row" key={player.id}>
      <div><PregamePlayer player={player} /><small className="muted pregame-stat-caption">{player.description ?? "Reason unavailable"}
        {player.date && " · Reported " + player.date}</small></div>
      <Badge status={player.status} />
    </div>)}
  </section>;
}

function RosterTable({ title, rows }) {
  if (!rows.length) return null;
  return <div className="table-wrap box-table-wrap" tabIndex={0} role="region" aria-label={title + " season averages"}>
    <table className="team-box-table pregame-table">
      <thead><tr><th scope="col">{title}</th><th scope="col">Status</th>
        {columns.map(([key, label]) => <th key={key} scope="col">{label}</th>)}</tr></thead>
      <tbody>{rows.map((player) => <tr key={player.id}>
        <th scope="row"><PregamePlayer player={player} /></th><td><Badge status={player.availability} /></td>
        {columns.map(([key, , percent]) => <td key={key}>{key === "gamesPlayed" ? player[key] ?? "—" : formatTeamStat(player[key], percent)}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

export function PregameTeam({ data, injuriesUpdatedAt }) {
  return <section className="nba-panel game-detail-panel pregame-team">
    <Lineup data={data} showStats />
    <h4>Season Averages</h4>
    <p className="muted">Saved stats · {standingsSnapshot.updated}. Availability is shown only when verified.</p>
    <RosterTable title="Starters" rows={data.starters} />
    <RosterTable title="Available Bench" rows={data.available} />
    {!data.available.length && <p className="muted">No bench players have confirmed availability.</p>}
    <RosterTable title="Other Roster Players" rows={data.unconfirmed} />
    <Injuries data={data} updatedAt={injuriesUpdatedAt} />
  </section>;
}

export function PregameComparison({ away, home, injuriesUpdatedAt }) {
  const stats = leagueStats("season");
  const comparison = [["ppg", "PPG"], ["oppPpg", "OPPG"], ["fg", "FG%", true], ["three", "3P%", true], ["rebounds", "REB"], ["assists", "AST"]];
  return <>
    <section className="nba-panel game-detail-panel">
      <h3>Starting Lineups</h3>
      <div className="pregame-comparison"><Lineup data={away} /><Lineup data={home} /></div>
    </section>
    <section className="nba-panel game-detail-panel">
      <h3>Season Team Comparison</h3>
      <table className="pregame-comparison-table"><thead><tr><th>{away.team.abbreviation}</th><th>Stat</th><th>{home.team.abbreviation}</th></tr></thead>
        <tbody>{comparison.map(([key, label, percent]) => <tr key={key}>
          <td>{formatTeamStat(stats.get(away.team.id)?.[key], percent)}</td><th scope="row">{label}</th>
          <td>{formatTeamStat(stats.get(home.team.id)?.[key], percent)}</td>
        </tr>)}</tbody>
      </table>
    </section>
    <section className="nba-panel game-detail-panel"><h3>Player Availability</h3>
      <div className="pregame-comparison"><Injuries data={away} updatedAt={injuriesUpdatedAt} /><Injuries data={home} updatedAt={injuriesUpdatedAt} /></div>
    </section>
  </>;
}
