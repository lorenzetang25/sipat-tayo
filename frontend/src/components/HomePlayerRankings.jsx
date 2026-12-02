import React, { useEffect, useRef, useState } from "react";
import { standingsSnapshot } from "../data/standings.js";
import { navigate, teamById } from "../features/nba-view.js";
import { rankingSections } from "../features/player-rankings.js";
import { PlayerPhoto, TeamMark } from "./NbaVisuals.jsx";

const dateFormat = new Intl.DateTimeFormat("en-PH", { timeZone: "UTC", month: "short", day: "numeric" });
const shortDate = (date) => dateFormat.format(new Date(date));

function RankingRows({ rows, onSelect }) {
  if (!rows.length) return <p className="muted ranking-empty">Rankings are unavailable.</p>;
  return (
    <ol className="ranking-rows">
      {rows.map(({ player, rank }) => {
        const team = teamById.get(player.teamId);
        return (
          <li key={player.id} value={rank}>
            <button type="button" className="ranking-player" onClick={() => onSelect(player.id)}>
              <span className="ranking-place">{rank}</span>
              <span className="activity-avatar">
                <PlayerPhoto image={player.image} name={player.name} />
                <TeamMark team={team} />
              </span>
              <span className="ranking-identity">
                <strong>{player.name}</strong>
                <small>{team.abbreviation} · {player.gamesPlayed ?? "—"} GP</small>
              </span>
              <span className="ranking-stat">
                <strong>{Number.isFinite(player.points) ? player.points.toFixed(1) : "—"}</strong>
                <small>PPG</small>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function RankingSource({ section }) {
  return <p className="ranking-source">
    <a href={section.source}>{section.sourceLabel}</a> · <time dateTime={section.updated}>{shortDate(section.updated)}</time>
  </p>;
}

export default function HomePlayerRankings() {
  const dialog = useRef(null);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    if (expanded && !dialog.current.open) dialog.current.showModal();
  }, [expanded]);

  function openPlayer(playerId) {
    if (dialog.current.open) dialog.current.close();
    navigate({ playerId });
  }

  function showMore(section) {
    if (section.key === "scoring") {
      navigate({ section: "players", sort: "points" });
      return;
    }
    setExpanded({ ...section });
  }

  return (
    <div className="home-rankings">
      <div className="ranking-grid">
        {rankingSections.map((section) => (
          <section className="nba-panel ranking-panel" key={section.key} aria-labelledby={"ranking-" + section.key}>
            <div className="panel-heading"><h2 id={"ranking-" + section.key}>{section.title}</h2>
              <button className="nba-text-button" type="button" aria-label={"View more " + section.title}
                onClick={() => showMore(section)}>View more <span aria-hidden="true">↗</span></button>
            </div>
            <RankingSource section={section} />
            <RankingRows rows={section.rows.slice(0, 5)} onSelect={openPlayer} />
          </section>
        ))}
      </div>
      <p className="ranking-date muted">Player stats updated <time dateTime={standingsSnapshot.updated}>{standingsSnapshot.updated}</time>.</p>
      <dialog className="ranking-dialog nba-panel" ref={dialog} aria-labelledby="full-ranking-title">
        {expanded && <>
          <div className="panel-heading"><h2 id="full-ranking-title">{expanded.title}</h2>
            <button className="league-btn" type="button" onClick={() => dialog.current.close()}>Close</button></div>
          <RankingSource section={expanded} />
          <RankingRows rows={expanded.rows} onSelect={openPlayer} />
        </>}
      </dialog>
    </div>
  );
}
