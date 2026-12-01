import React from "react";
import { playerImage, players } from "../data/basketball.js";
import { navigate } from "../features/nba-view.js";
import { periodName, statLabel, teamMetrics, validPeriods } from "../features/game-details.js";
import { PlayerPhoto, TeamMark } from "./NbaVisuals.jsx";

const activePlayers = new Map(players.map((player) => [player.id, player]));
const columns = [
  ["minutes", "MIN"], ["points", "PTS"], ["rebounds", "REB"], ["assists", "AST"],
  ["steals", "STL"], ["blocks", "BLK"], ["plusMinus", "+/−"], ["fgPct", "FG%"],
  ["fg", "FG"], ["three", "3PT"], ["ft", "FT"], ["turnovers", "TO"],
  ["fouls", "PF"], ["offRebounds", "OREB"], ["defRebounds", "DREB"], ["tsPct", "TS%"]
];

function PlayerIdentity({ player }) {
  const active = activePlayers.get(player.id);
  const content = <><PlayerPhoto image={playerImage(player.id)} name={player.name} />
    <span><strong>{player.name}</strong>{player.position && <small>{player.position}</small>}</span></>;
  return active ?
    <button type="button" className="box-player-identity" onClick={() => navigate({ playerName: active.name })}>{content}</button> :
    <span className="box-player-identity">{content}</span>;
}

function QuarterScore({ game, away, home }) {
  const { awayQuarters, homeQuarters, awayScore, homeScore } = game;
  const valid = validPeriods(awayQuarters, awayScore) && validPeriods(homeQuarters, homeScore) &&
    awayQuarters.length === homeQuarters.length;
  if (!valid) return <p className="muted">Verified quarter scores are unavailable.</p>;
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Quarter scores">
      <table className="quarter-table">
        <thead><tr><th scope="col">Team</th>{awayQuarters.map((_, index) =>
          <th scope="col" key={index}>{periodName(index + 1)}</th>)}<th scope="col">Total</th></tr></thead>
        <tbody>{[[away, awayQuarters, awayScore], [home, homeQuarters, homeScore]].map(([team, quarters, score]) => (
          <tr key={team.abbreviation}><th scope="row">{team.abbreviation}</th>
            {quarters.map((points, index) => <td key={index}>{points}</td>)}<td><strong>{score}</strong></td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function TeamComparison({ away, home, box }) {
  if (!box?.away?.stats || !box?.home?.stats) return <p className="muted">Team comparisons are unavailable.</p>;
  return (
    <div className="comparison">
      <div className="comparison-teams"><span><TeamMark team={away} /> {away.abbreviation}</span>
        <span>{home.abbreviation} <TeamMark team={home} /></span></div>
      {teamMetrics.map(([key, label, percent]) => {
        const left = box.away.stats[key];
        const right = box.home.stats[key];
        const max = percent ? 1 : Math.max(left ?? 0, right ?? 0, 1);
        return (
          <div className="comparison-stat" key={key}>
            <div><strong>{statLabel(left, percent)}</strong><span>{label}</span><strong>{statLabel(right, percent)}</strong></div>
            <div className="comparison-bars" aria-hidden="true">
              <span><i style={{ width: Math.min(100, ((left ?? 0) / max) * 100) + "%" }} /></span>
              <span><i style={{ width: Math.min(100, ((right ?? 0) / max) * 100) + "%" }} /></span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function GameSummary({ game, away, home, box, gameDate }) {
  const summary = {
    ...game, awayQuarters: box?.away?.quarters ?? game.awayQuarters, homeQuarters: box?.home?.quarters ?? game.homeQuarters
  };
  const sides = [box?.away, box?.home].filter(Boolean);
  const leaders = sides.length ? sides.flatMap((side) => [...side.players].filter((player) => !player.dnp)
    .sort((a, b) => b.points - a.points).slice(0, 2).map((player) => ({ ...player, teamId: side.id }))) :
    (game.performers ?? []).map(({ playerId, ...player }) => ({ ...player, id: playerId }));
  leaders.sort((a, b) => b.points - a.points);

  return (
    <div className="game-summary-stack">
      <section className="nba-panel game-detail-panel"><h3>Quarter-by-Quarter</h3>
        <QuarterScore game={summary} away={away} home={home} />
      </section>
      <section className="nba-panel game-detail-panel"><h3>Team Comparison</h3>
        <TeamComparison away={away} home={home} box={box} />
      </section>
      <section className="nba-panel game-detail-panel"><h3>Top Performers</h3>
        {leaders.length ? <div className="performer-grid">{leaders.map((player) => (
          <article key={player.id} className="box-performer">
            <PlayerIdentity player={player} />
            <small>{player.teamId === away.id ? away.name : home.name}{player.points === leaders[0].points && " · Leading scorer"}</small>
            <strong>{player.points} PTS · {player.rebounds} REB · {player.assists} AST</strong>
            {(Number.isFinite(player.steals) || Number.isFinite(player.blocks)) &&
              <small>{statLabel(player.steals)} STL · {statLabel(player.blocks)} BLK</small>}
          </article>
        ))}</div> : <p className="muted">Top performers are unavailable.</p>}
      </section>
      <section className="nba-panel game-detail-panel"><h3>Game Information</h3>
        <dl className="game-information">
          <div><dt>Tipoff</dt><dd>{gameDate}</dd></div>
          <div><dt>Arena</dt><dd>{game.venue || "Unavailable"}</dd></div>
          <div><dt>Status</dt><dd>{game.statusLabel}</dd></div>
        </dl>
        {game.id && <p className="box-source"><a href={`https://www.nba.com/game/${away.abbreviation.toLowerCase()}-vs-${home.abbreviation.toLowerCase()}-${game.id}/box-score`}>
          Official NBA box score
        </a></p>}
      </section>
    </div>
  );
}

function boxValue(player, key) {
  const value = player[key];
  if (Array.isArray(value)) return value.every(Number.isFinite) ? value.join("–") : "—";
  if (key === "plusMinus" && value > 0) return "+" + value;
  if (key === "minutes") return value || "—";
  return statLabel(value, key === "fgPct" || key === "tsPct");
}

function PlayerTable({ list, label }) {
  if (!list.length) return null;
  return (
    <div className="table-wrap box-table-wrap" tabIndex={0} role="region" aria-label={label + " box score"}>
      <table className="team-box-table">
        <thead><tr><th scope="col">{label}</th>{columns.map(([key, name]) => <th key={key} scope="col">{name}</th>)}</tr></thead>
        <tbody>{list.map((player) => (
          <tr key={player.id}>
            <th scope="row"><PlayerIdentity player={player} /></th>
            {player.dnp ? <td className="muted" colSpan={columns.length}>DNP</td> : columns.map(([key]) => (
              <td key={key} className={key === "plusMinus" && player.plusMinus ?
                (player.plusMinus > 0 ? "plus-positive" : "plus-negative") : undefined}>{boxValue(player, key)}</td>
            ))}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

export function TeamBoxScore({ team, box }) {
  return (
    <section className="nba-panel game-detail-panel team-box">
      <h3><TeamMark team={team} /> {team.name}</h3>
      {box?.players?.length ? <>
        <dl className="box-overall">{teamMetrics.map(([key, label, percent]) => (
          <div key={key}><dt>{label}</dt><dd>{statLabel(box.stats?.[key], percent)}</dd></div>
        ))}</dl>
        <PlayerTable label="Starters" list={box.players.filter((player) => player.starter)} />
        <PlayerTable label="Bench" list={box.players.filter((player) => !player.starter)} />
      </> : <p className="muted">Verified player box scores are unavailable for this matchup.</p>}
    </section>
  );
}
