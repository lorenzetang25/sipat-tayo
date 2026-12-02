import React, { useEffect, useRef, useState } from "react";
import GamePlayFeed from "../components/GamePlayFeed.jsx";
import NbaActivityFeed from "../components/NbaActivityFeed.jsx";
import { TeamMark } from "../components/NbaVisuals.jsx";
import { TeamDifferential, TeamRecentResults, TeamSchedule } from "../components/TeamProfileGames.jsx";
import TeamProfileRoster from "../components/TeamProfileRoster.jsx";
import TeamProfileStats from "../components/TeamProfileStats.jsx";
import { currentStandings, formatRecord, standingsSnapshot } from "../data/standings.js";
import { archivedPlays, useArchivedBox } from "../features/nba-archive.js";
import { archivedGameIds, performanceRanks, schedulesByTeam, teamBios } from "../features/team-profile.js";
import { dateKey, teamById } from "../features/nba-view.js";

const tabs = ["Feed", "Schedule", "Plays", "Players"];
const favoriteKey = "sipat-tayo.favorite-teams.v1";

function savedFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(favoriteKey));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function ArchivedTeamPlays({ game, team }) {
  const { box, loading } = useArchivedBox(game);
  const side = game.homeTeamId === team.id ? box?.home : box?.away;
  const participants = new Set(side?.players.map((player) => player.id));
  const plays = archivedPlays(box).filter((play) => play.teamId === team.id ||
    (play.teamId == null && participants.has(play.playerId)));
  return <GamePlayFeed plays={plays} game={game} away={teamById.get(game.awayTeamId)}
    home={teamById.get(game.homeTeamId)} box={box} loading={loading} compactFilters />;
}

function TeamPlays({ team, completed }) {
  const archive = completed.filter(({ game }) => archivedGameIds.has(game.id)).slice(0, 3);
  const [gameId, setGameId] = useState(archive[0]?.game.id);
  const selected = archive.find(({ game }) => game.id === gameId);
  if (!selected) return <p className="muted">Verified play-by-play is unavailable for this team.</p>;
  return <>
    <div className="control team-profile-control">
      <label htmlFor="team-plays-game">Archived game</label>
      <select id="team-plays-game" value={gameId} onChange={(event) => setGameId(event.target.value)}>
        {archive.map(({ game, opponent, home }) => <option key={game.id} value={game.id}>
          {dateKey(game.tipoff)} · {home ? "vs. " : "at "}{opponent.name}
        </option>)}
      </select>
    </div>
    <ArchivedTeamPlays key={gameId} game={selected.game} team={team} />
  </>;
}

function TeamDashboard({ team }) {
  const title = useRef(null);
  const [tab, setTab] = useState("Feed");
  const [bioOpen, setBioOpen] = useState(false);
  const [favorites, setFavorites] = useState(savedFavorites);
  const [favoriteError, setFavoriteError] = useState("");
  const favorite = favorites.includes(team.id);
  const standing = currentStandings.get(team.id);
  const bio = teamBios[team.id];
  const schedule = schedulesByTeam.get(team.id);
  const completed = schedule.filter((row) => row.differential !== null);
  const ranks = performanceRanks(team.id);

  useEffect(() => { title.current?.focus({ preventScroll: true }); }, []);

  function toggleFavorite() {
    const next = favorite ? favorites.filter((id) => id !== team.id) : [...favorites, team.id];
    try {
      localStorage.setItem(favoriteKey, JSON.stringify(next));
      setFavorites(next);
      setFavoriteError("");
    } catch {
      setFavoriteError("This browser could not save your favorite.");
    }
  }

  function handleTabKey(event, index) {
    const next = { ArrowLeft: (index + 3) % 4, ArrowRight: (index + 1) % 4, Home: 0, End: 3 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setTab(tabs[next]);
    document.getElementById("team-tab-" + tabs[next])?.focus();
  }

  return (
    <>
      <div className="team-profile-heading">
        <div><h2 id="team-profile-title" ref={title} tabIndex={-1}>Team Profile</h2>
          <p className="muted">Updated <time dateTime={standingsSnapshot.updated}>{standingsSnapshot.updated}</time></p></div>
        <div className="team-profile-actions">
          <div className="control team-profile-control"><label htmlFor="team-profile-season">Season</label>
            <select id="team-profile-season"><option>{standingsSnapshot.season.replace("-", "–")}</option></select>
          </div>
          <button className="league-btn" type="button" aria-pressed={favorite} onClick={toggleFavorite}>
            {favorite ? "★ Favorited" : "☆ Favorite"}
          </button>
        </div>
      </div>
      {favoriteError && <p role="status" className="muted">{favoriteError}</p>}
      <div className="nba-dashboard team-dashboard">
        <div className="nba-main-column">
          <section className="nba-panel team-profile-panel">
            <div className="team-profile-hero">
              <TeamMark team={team} />
              <div><h3>{team.name}</h3>
                <p>{formatRecord([standing?.wins ?? team.wins, standing?.losses ?? team.losses])}
                  {standing?.streak ? " · " + standing.streak : ""} · #{standing?.rank ?? team.conferenceRank} {team.conference === "East" ? "Eastern" : "Western"} Conference</p>
              </div>
              <button className="nba-text-button" type="button" aria-expanded={bioOpen} aria-controls="team-profile-bio"
                onClick={() => setBioOpen(!bioOpen)}>{bioOpen ? "Hide Bio" : "View Bio"}</button>
            </div>
            <dl className="team-bio game-information" id="team-profile-bio" hidden={!bioOpen}>
              {[["Founded", bio?.founded], ["Location", bio?.location], ["Arena", team.arena], ["Head Coach", bio?.coach],
                ["Championships", bio?.titles?.length ? bio.titles.join(", ") : bio?.titles ? "None" : null]]
                .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "Unavailable"}</dd></div>)}
            </dl>
            <div className="team-rank-strip" aria-label="NBA performance rankings">
              {ranks.map(([label, rank]) => <span key={label}><strong>{rank ? "#" + rank : "N/A"}</strong><small>{label}</small></span>)}
            </div>
            <p className="muted team-profile-note">NBA rank by average point differential in completed games</p>
          </section>
          <div className="match-tabs" role="tablist" aria-label="Team profile">
            {tabs.map((label, index) => (
              <button key={label} id={"team-tab-" + label} type="button" role="tab" aria-selected={tab === label}
                aria-controls="team-profile-content" tabIndex={tab === label ? 0 : -1}
                onClick={() => setTab(label)} onKeyDown={(event) => handleTabKey(event, index)}>{label}</button>
            ))}
          </div>
          <div className="team-profile-content" id="team-profile-content" role="tabpanel"
            aria-labelledby={"team-tab-" + tab} tabIndex={0}>
            {tab === "Feed" && <>
              <TeamProfileStats team={team} />
              <TeamDifferential completed={completed} />
              <TeamRecentResults completed={completed} onSchedule={() => setTab("Schedule")} />
            </>}
            {tab === "Schedule" && <TeamSchedule schedule={schedule} />}
            {tab === "Plays" && <TeamPlays team={team} completed={completed} />}
            {tab === "Players" && <TeamProfileRoster team={team} />}
          </div>
        </div>
        <NbaActivityFeed />
      </div>
    </>
  );
}

export default function TeamProfilePage() {
  const section = useRef(null);
  const [selection, setSelection] = useState(null);
  useEffect(() => {
    const node = section.current;
    const open = (event) => setSelection((previous) => ({
      id: event.detail,
      visit: (previous?.visit ?? 0) + 1
    }));
    node.addEventListener("open-team-profile", open);
    return () => node.removeEventListener("open-team-profile", open);
  }, []);

  return (
    <section id="team-profile" className="section" ref={section} aria-labelledby="team-profile-title">
      <button className="league-btn match-back" type="button" id="team-profile-back">← Back</button>
      {selection ? <TeamDashboard key={selection.visit} team={teamById.get(selection.id)} /> : <h2 id="team-profile-title">Team Profile</h2>}
    </section>
  );
}
