import React, { useState } from "react";
import { games, playerImage } from "../data/basketball.js";
import { dateKey, navigate, teamById } from "../features/nba-view.js";
import { PlayerPhoto, TeamMark } from "./NbaVisuals.jsx";

const dateFormat = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });
const finals = games.filter((game) => game.status === "final").toReversed();
const activityFilters = ["All", "Highlights", "Scoring", "Results"];

export default function ActivityFeed({ excludeGameId }) {
  const [filter, setFilter] = useState("All");
  const entries = finals.filter((game) => game.id !== excludeGameId).slice(0, 12).flatMap((game) => {
    const player = [...(game.performers ?? [])].sort((a, b) => b.points - a.points)[0];
    const count = player ? [player.points, player.rebounds, player.assists].filter((value) => value >= 10).length : 0;
    const team = teamById.get(game.homeScore > game.awayScore ? game.homeTeamId : game.awayTeamId);
    const opponent = teamById.get(game.homeScore > game.awayScore ? game.awayTeamId : game.homeTeamId);
    return [
      ...(player ? [{ kind: count === 3 ? "Triple-double" : count === 2 ? "Double-double" : "Scoring", player, game,
        team: teamById.get(player.teamId), highlight: count >= 2 || player.points >= 30 }] : []),
      { kind: "Result", game, team, opponent, player: game.performers?.find((line) => line.teamId === team.id) }
    ];
  }).filter((entry) => filter === "All" ||
    (filter === "Results" && entry.kind === "Result") ||
    (filter === "Scoring" && entry.kind !== "Result") ||
    (filter === "Highlights" && entry.highlight)).slice(0, 7);
  return (
    <aside className="nba-panel activity-feed" aria-labelledby="activity-title">
      <div className="panel-heading"><h2 id="activity-title">NBA Activity</h2><span className="snapshot-dot" aria-hidden="true" /></div>
      <p className="muted activity-caption">Verified game summaries</p>
      <div className="nba-segments" aria-label="Filter activity">
        {activityFilters.map((label) => <button key={label} type="button" aria-pressed={label === filter}
          onClick={() => setFilter(label)}>{label}</button>)}
      </div>
      <div className="activity-list">
        {entries.map(({ kind, player, game, team, opponent }) => (
          <button type="button" key={game.id + kind} className="activity-item" onClick={(event) => navigate({ gameId: game.id, trigger: event.currentTarget })}>
            <span className="activity-avatar">
              {player && <PlayerPhoto image={playerImage(player.playerId)} name={player.name} />}
              <TeamMark team={team} />
            </span>
            <span className="activity-content">
              <span className="activity-type">{kind} <span>· {dateFormat.format(new Date(dateKey(game.tipoff) + "T12:00:00Z"))}</span></span>
              <strong>{opponent ? team.abbreviation + " defeats " + opponent.abbreviation : player.name}</strong>
              <span>{opponent ? Math.max(game.homeScore, game.awayScore) + "–" + Math.min(game.homeScore, game.awayScore) +
                (player ? " · " + player.name + " · " + player.points + " PTS" : "") :
                player.points + " PTS · " + player.rebounds + " REB · " + player.assists + " AST"}</span>
            </span>
          </button>
        ))}
        {!entries.length && <p className="muted">No verified updates in this category.</p>}
      </div>
    </aside>
  );
}
