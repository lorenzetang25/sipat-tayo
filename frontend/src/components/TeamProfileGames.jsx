import React, { useState } from "react";
import { navigate, teamById } from "../features/nba-view.js";
import { TeamMark } from "./NbaVisuals.jsx";

const dateFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" });
const scheduleFilters = ["All", "Upcoming", "Completed"];

function gameDate(game) {
  return dateFormat.format(new Date(game.tipoff)) + " PHT";
}

function openGame(event, game) {
  navigate({ gameId: game.id, trigger: event.currentTarget });
}

export function TeamDifferential({ completed }) {
  const series = completed.slice(0, 10).toReversed();
  const scale = Math.max(1, ...series.map((row) => Math.abs(row.differential)));

  return (
    <section className="nba-panel team-profile-panel">
      <h3>Recent Point Differential</h3>
      <p className="muted team-profile-note">Last {series.length} completed games · team score minus opponent score</p>
      {series.length ? <div className="team-chart-scroll" tabIndex={0} role="region" aria-label="Point differential chart">
        <div className="team-chart" style={{ "--game-count": series.length }}>
          {series.map(({ game, opponent, home, differential }) => {
            const signed = differential > 0 ? "+" + differential : String(differential);
            const label = (home ? "vs " : "@ ") + opponent.abbreviation;
            return (
              <button key={game.id} className={differential > 0 ? "team-chart-game win" : "team-chart-game loss"}
                type="button" onClick={(event) => openGame(event, game)}
                aria-label={label + ", point differential " + signed + ", view game details"}>
                <span className="team-chart-plot"><span className="team-chart-bar" style={{ "--bar-size": Math.abs(differential) / scale * 36 + "%" }}>
                  <strong>{signed}</strong>
                </span></span>
                <small>{label}</small>
              </button>
            );
          })}
        </div>
      </div> : <p className="muted">No completed games available.</p>}
    </section>
  );
}

function TeamResult({ game }) {
  const away = teamById.get(game.awayTeamId);
  const home = teamById.get(game.homeTeamId);
  return (
    <button type="button" className="team-result-row" onClick={(event) => openGame(event, game)}>
      <span className="team-result-date"><strong>Final</strong><time dateTime={game.tipoff}>{gameDate(game)}</time></span>
      {[[away, game.awayScore, game.homeScore, "Away"], [home, game.homeScore, game.awayScore, "Home"]].map(([team, score, other, role]) => (
        <span key={team.id} className={"team-result-side" + (score > other ? " won" : "")}>
          <TeamMark team={team} /><span>{team.name}<small>{role}</small></span>
          <strong>{score}{score > other && <span aria-label="Winner"> ▸</span>}</strong>
        </span>
      ))}
    </button>
  );
}

export function TeamRecentResults({ completed, onSchedule }) {
  return (
    <section className="nba-panel team-profile-panel">
      <div className="panel-heading"><h3>Recent Results</h3>
        <button type="button" className="nba-text-button" onClick={onSchedule}>View More</button></div>
      <div className="team-results">{completed.slice(0, 5).map(({ game }) => <TeamResult key={game.id} game={game} />)}</div>
      {!completed.length && <p className="muted">No completed games available.</p>}
    </section>
  );
}

export function TeamSchedule({ schedule }) {
  const [filter, setFilter] = useState("All");
  const [limit, setLimit] = useState(15);
  const upcoming = schedule.filter(({ game }) => game.status === "upcoming" && Date.parse(game.tipoff) >= Date.now()).toReversed();
  const completed = schedule.filter((row) => row.differential !== null);
  const other = schedule.filter((row) => row.differential === null && !upcoming.includes(row));
  const rows = filter === "Upcoming" ? upcoming : filter === "Completed" ? completed : [...upcoming, ...completed, ...other];

  return (
    <section className="nba-panel team-profile-panel">
      <h3>Schedule</h3>
      <div className="nba-segments" role="group" aria-label="Game status">
        {scheduleFilters.map((label) => <button key={label} type="button" aria-pressed={filter === label}
          onClick={() => { setFilter(label); setLimit(15); }}>{label}</button>)}
      </div>
      {rows.slice(0, limit).map((row) => {
        const { game, opponent, home, differential } = row;
        const final = differential !== null;
        const status = final ? "Final" : upcoming.includes(row) ? "Upcoming" :
          game.status === "postponed" ? "Postponed" : "Result unavailable";
        const score = home ? game.homeScore : game.awayScore;
        const opponentScore = home ? game.awayScore : game.homeScore;
        return <button key={game.id} type="button" className="team-schedule-row" onClick={(event) => openGame(event, game)}>
          <TeamMark team={opponent} /><span><strong>{home ? "vs. " : "at "}{opponent.name}</strong>
            <small>{gameDate(game)}{game.venue ? " · " + game.venue : ""}</small></span>
          <span><strong>{final ? (differential > 0 ? "W " : "L ") + score + "–" + opponentScore : status}</strong>
            {final && <small>{status}</small>}</span>
        </button>;
      })}
      {!rows.length && <p className="muted">No games match this filter.</p>}
      {rows.length > limit && <button type="button" className="league-btn game-link" onClick={() => setLimit(limit + 15)}>Show More Games</button>}
    </section>
  );
}
