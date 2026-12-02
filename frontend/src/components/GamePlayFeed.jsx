import React, { useState } from "react";
import { playerImage } from "../data/basketball.js";
import { formatClock, periodName } from "../features/game-details.js";
import { PlayerPhoto, TeamMark } from "./NbaVisuals.jsx";

const filters = ["All Plays", "Scoring", "Rebounds", "Assists", "Defensive Plays"];
const pageSize = 40;

function matchFilter(play, filter) {
  const text = [play.type, play.subType, play.description].join(" ").toLowerCase();
  if (filter === "Scoring") return /made shot|freethrow|free throw|makes|dunk|layup|jump shot|\b[23]pt\b|(?:two|three)point/.test(text);
  if (filter === "Rebounds") return text.includes("rebound");
  if (filter === "Assists") return /assist|\bast\b/.test(text);
  if (filter === "Defensive Plays") return /steal|block|defensive rebound/.test(text);
  return true;
}

function periodEnd(play) {
  if (!((play.type === "period" && play.subType === "end") || /end of .*?(?:quarter|period|overtime)/i.test(play.description))) return "";
  if (play.period === 2) return "Halftime";
  const ordinal = ["", "1st", "2nd", "3rd", "4th"][play.period];
  return ordinal ? "End of " + ordinal + " Quarter" : "End of " + periodName(play.period);
}

export default function GamePlayFeed({ plays, game, away, home, box, loading, error, compactFilters = false }) {
  const [filter, setFilter] = useState("All Plays");
  const [limit, setLimit] = useState(pageSize);
  const matching = plays.filter((play) => matchFilter(play, filter));
  const players = new Map([...(box?.away?.players ?? []), ...(box?.home?.players ?? [])].map((player) => [player.id, player]));

  return (
    <section className="nba-panel game-detail-panel game-play-feed">
      <div className="panel-heading"><h3>Play-by-Play</h3><small className="muted">Newest first</small></div>
      <div className="nba-segments" aria-label="Play filters">
        {filters.filter((name) => !compactFilters || !["Rebounds", "Assists"].includes(name)).map((name) => (
          <button key={name} type="button" aria-pressed={filter === name}
            onClick={() => { setFilter(name); setLimit(pageSize); }}>{compactFilters && name === "Defensive Plays" ? "Defense" : name}</button>
        ))}
      </div>
      {error && <p role="status" className="muted">{error}{plays.length ? " Showing the last available plays." : ""}</p>}
      {loading && <p role="status" className="muted">Loading play-by-play…</p>}
      {!loading && !matching.length && <p className="muted">{plays.length ? "No plays match this filter." :
        game.status === "upcoming" ? "Play-by-play starts after tipoff." : "Verified play-by-play is unavailable for this game."}</p>}
      {matching.length > 0 && <ol className="game-play-list">
        {game.status === "final" && filter === "All Plays" && <li className="play-separator">
          <strong>Final Score</strong><span>{away.abbreviation} {game.awayScore} · {home.abbreviation} {game.homeScore}</span>
        </li>}
        {matching.slice(0, limit).map((play, index) => {
          const separator = periodEnd(play);
          const clock = [periodName(play.period), formatClock(play.clock)].filter(Boolean).join(" · ");
          const hasScore = Number.isFinite(play.awayScore) && Number.isFinite(play.homeScore);
          const score = hasScore ? play.awayScore + "–" + play.homeScore : "";
          if (separator) return <li className="play-separator" key={play.id ?? index}><strong>{separator}</strong><span>{score}</span></li>;
          const player = players.get(play.playerId);
          const playerName = player?.name ?? play.playerName;
          const team = (play.teamId && play.teamId === away.id) || play.teamAlias === away.abbreviation ? away :
            (play.teamId && play.teamId === home.id) || play.teamAlias === home.abbreviation ? home : null;
          return <li className="game-play" key={play.id ?? index}>
            <span className="activity-avatar">
              {playerName && <PlayerPhoto name={playerName} image={play.playerId ? playerImage(play.playerId) : null} />}
              {team && <TeamMark team={team} />}
            </span>
            <div className="game-play-copy">
              <span className="play-meta">{clock}{score && <strong>{score}</strong>}</span>
              {playerName && <strong>{playerName}</strong>}
              <span>{play.description}</span>
              {player && !player.dnp && <small className="muted">Game totals · {player.points} PTS · {player.rebounds} REB · {player.assists} AST</small>}
            </div>
          </li>;
        })}
      </ol>}
      {matching.length > limit && <button className="league-btn game-link" type="button" onClick={() => setLimit(limit + pageSize)}>Show more plays</button>}
    </section>
  );
}
