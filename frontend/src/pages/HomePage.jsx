import React, { useEffect, useRef, useState } from "react";
import { games, nba, playerImage, players } from "../data/basketball.js";
import { lastUpdated } from "../data/nba-season.js";
import { PlayerPhoto, TeamMark } from "../components/NbaVisuals.jsx";
import { dateKey, navigate, shiftDay, teamById, tipoffTime } from "../features/nba-view.js";

const dayFormat = new Intl.DateTimeFormat("en-PH", { weekday: "short", timeZone: "UTC" });
const dateFormat = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });
const fullDateFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "full", timeZone: "UTC" });
const gameDates = new Map();
for (const game of games) {
  const date = dateKey(game.tipoff);
  if (!gameDates.has(date)) gameDates.set(date, []);
  gameDates.get(date).push(game);
}
const finals = games.filter((game) => game.status === "final").toReversed();
const categories = { points: "PPG", rebounds: "RPG", assists: "APG" };
const activityFilters = ["All", "Highlights", "Scoring", "Results"];

function openGame(event, game, liveGame) {
  navigate(liveGame?.status === "live" ? { liveGame } : { gameId: game.id, trigger: event.currentTarget });
}

function useLiveSchedule(section) {
  const [visible, setVisible] = useState(true);
  const [live, setLive] = useState([]);
  useEffect(() => {
    const node = section.current;
    const change = (event) => setVisible(event.detail);
    node.addEventListener("visibility-change", change);
    return () => node.removeEventListener("visibility-change", change);
  }, [section]);
  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch("/api/nba/games", { signal: controller.signal });
        if (!response.ok) { setLive([]); return; }
        const list = await response.json();
        if (!controller.signal.aborted) setLive(list.filter((game) => game.status === "live"));
      } catch {
        if (!controller.signal.aborted) setLive([]);
      }
    }
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => { clearInterval(timer); controller.abort(); };
  }, [visible]);
  return live;
}

function ScoreCard({ game, liveGame }) {
  const away = teamById.get(game.awayTeamId);
  const home = teamById.get(game.homeTeamId);
  const final = game.status === "final";
  const waiting = game.status === "upcoming" && Date.parse(game.tipoff) < Date.now();
  const status = final ? "Final" : liveGame ? "Live" : waiting ? "Awaiting result" :
    game.status === "upcoming" ? "Upcoming" : "Status unavailable";
  const awayScore = liveGame?.awayScore ?? game.awayScore;
  const homeScore = liveGame?.homeScore ?? game.homeScore;
  return (
    <button className="nba-score-card" type="button" onClick={(event) => openGame(event, game, liveGame)}>
      <span className="score-card-top"><span className={liveGame ? "score-status is-live" : "score-status"}>{status}</span>
        <time dateTime={game.tipoff}>{tipoffTime.format(new Date(game.tipoff))}</time></span>
      {[[away, awayScore, homeScore], [home, homeScore, awayScore]].map(([team, score, other]) => (
        <span className={"score-card-team" + (final && score > other ? " is-winner" : "")} key={team.id}>
          <TeamMark team={team} /><span>{team.name}</span>
          <strong>{score ?? "–"}{final && score > other && <span className="winner-caret" aria-label="Winner">▸</span>}</strong>
        </span>
      ))}
    </button>
  );
}

function DateRail({ selected, onSelect, today }) {
  const dates = Array.from({ length: 7 }, (_, index) => shiftDay(selected, index - 3));
  return (
    <div className="date-navigation" aria-label="Game dates">
      <button className="date-arrow" type="button" aria-label="Previous date" onClick={() => onSelect(shiftDay(selected, -1))}>‹</button>
      <div className="date-track" role="group" aria-label="Select a game date">
        {dates.map((date) => {
          const day = new Date(date + "T12:00:00Z");
          return <button className="date-item" type="button" key={date} aria-pressed={date === selected}
            aria-label={fullDateFormat.format(day)} onClick={() => onSelect(date)}>
            <span>{date === today ? "Today" : dayFormat.format(day)}</span><strong>{dateFormat.format(day)}</strong>
          </button>;
        })}
      </div>
      <button className="date-arrow" type="button" aria-label="Next date" onClick={() => onSelect(shiftDay(selected, 1))}>›</button>
    </div>
  );
}

function Leaderboard() {
  const [category, setCategory] = useState("points");
  const leaders = players.filter((player) => Number.isFinite(player[category]))
    .sort((a, b) => b[category] - a[category] || b.gamesPlayed - a.gamesPlayed).slice(0, 3);
  return (
    <section className="nba-panel nba-leaders" aria-labelledby="nba-leaders-title">
      <div className="panel-heading"><h2 id="nba-leaders-title">League Leaders</h2>
        <button type="button" className="nba-text-button" onClick={() => navigate({ section: "players", sort: category })}>View all players <span aria-hidden="true">↗</span></button></div>
      <div className="nba-segments" aria-label="Stat category">
        {Object.entries(categories).map(([key, label]) => <button key={key} type="button" aria-pressed={key === category}
          onClick={() => setCategory(key)}>{label}</button>)}
      </div>
      <ol className="leader-track">
        {leaders.map((player, index) => (
          <li key={player.id}><button type="button" className="nba-leader" onClick={() => navigate({ playerName: player.name })}>
            <span className="leader-top"><span className="leader-rank">{String(index + 1).padStart(2, "0")}</span><TeamMark team={teamById.get(player.teamId)} /></span>
            <PlayerPhoto image={player.image} name={player.name} />
            <strong>{player.name}</strong>
            <span className="leader-value">{player[category].toFixed(1)} <small>{categories[category]}</small></span>
          </button></li>
        ))}
      </ol>
    </section>
  );
}

function ActivityFeed() {
  const [filter, setFilter] = useState("All");
  const entries = finals.slice(0, 12).flatMap((game) => {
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
          <button type="button" key={game.id + kind} className="activity-item" onClick={(event) => openGame(event, game)}>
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

export default function HomePage() {
  const section = useRef(null);
  const today = dateKey();
  const [selected, setSelected] = useState(today);
  const live = useLiveSchedule(section);
  const selectedGames = gameDates.get(selected) ?? [];
  const next = games.find((game) => game.status === "upcoming" && Date.parse(game.tipoff) >= Date.now());
  const featured = [["Next Game", next], ["Latest Result", finals[0]]];
  return (
    <section id="home" className="section active nba-home" ref={section}>
      <div className="nba-page-heading">
        <div><h1>NBA Dashboard</h1><p>{nba.season} Regular Season</p></div>
        <span className="snapshot-label"><span className="snapshot-dot" /> Snapshot · <time dateTime={lastUpdated}>{lastUpdated}</time></span>
      </div>
      <div className="nba-dashboard">
        <div className="nba-main-column">
          <section className="nba-panel nba-games" aria-labelledby="nba-games-title">
            <div className="panel-heading"><h2 id="nba-games-title">Games</h2>
              <button className="nba-text-button" type="button" onClick={() => navigate({ section: "standings" })}>Standings <span aria-hidden="true">↗</span></button></div>
            <div className="game-date-heading"><span>{fullDateFormat.format(new Date(selected + "T12:00:00Z"))} <small>· PHT</small></span>
              <button type="button" className="today-button" onClick={() => setSelected(today)}>Today</button></div>
            <DateRail selected={selected} today={today} onSelect={setSelected} />
            {selectedGames.length ? <div className="score-track" aria-label="Games for selected date">
              {selectedGames.map((game) => <ScoreCard key={game.id} game={game} liveGame={live.find((item) =>
                dateKey(item.scheduled) === selected &&
                item.homeAlias === teamById.get(game.homeTeamId).abbreviation &&
                item.awayAlias === teamById.get(game.awayTeamId).abbreviation)} />)}
            </div> : <p className="muted no-date-games">No verified games for this date in the snapshot.</p>}
          </section>
          <div className="featured-games">
            {featured.map(([label, game]) => game && <section className="featured-game" key={label}>
              <h2>{label}</h2><ScoreCard game={game} />
            </section>)}
          </div>
          <Leaderboard />
        </div>
        <ActivityFeed />
      </div>
    </section>
  );
}
