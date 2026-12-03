import React, { useEffect, useRef, useState } from "react";
import NbaActivityFeed from "../components/NbaActivityFeed.jsx";
import { GameSummary, TeamBoxScore } from "../components/GameBoxScore.jsx";
import GamePlayFeed from "../components/GamePlayFeed.jsx";
import { PregameComparison, PregameTeam, usePregameTeam } from "../components/PregameLineups.jsx";
import { TeamMark } from "../components/NbaVisuals.jsx";
import { archivedPlays, useArchivedBox } from "../features/nba-archive.js";
import { useFeed } from "../features/nba-feed.js";
import { formatClock, matchesLiveGame, periodName, teamFor } from "../features/game-details.js";
import { dateKey, navigate, shiftDay, teamById } from "../features/nba-view.js";

const dateFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short"
});
const statuses = {
  final: "Final", live: "Live", halftime: "Halftime", upcoming: "Upcoming",
  postponed: "Postponed", delayed: "Delayed", cancelled: "Cancelled", suspended: "Suspended"
};

function MatchSide({ team, box, score, isFinal, winner }) {
  const [wins, losses] = [box?.wins ?? team.wins, box?.losses ?? team.losses];
  const record = Number.isFinite(wins) && Number.isFinite(losses) ? wins + "–" + losses : "Record unavailable";
  const style = isFinal ? (winner ? " match-winner" : " match-loser") : "";
  return (
    <div className={"match-side" + style}>
      <TeamMark team={team} />
      {teamById.has(team.id) ? <button type="button" className="match-team-link"
        onClick={(event) => navigate({ teamId: team.id, trigger: event.currentTarget })}>{team.name}</button> : <strong>{team.name}</strong>}
      <small>{record}</small>
      {score != null && <span className="match-score">{score}</span>}
    </div>
  );
}

function MatchScoreboard({ game, away, home, box, gameDate }) {
  const final = game.status === "final";
  const showScores = ["live", "halftime", "final"].includes(game.status);
  const showClock = game.status === "live" || game.status === "halftime";
  return (
    <section className="nba-panel match-scoreboard" aria-label="Game scoreboard">
      <MatchSide team={away} box={box?.away} score={showScores ? game.awayScore : null} isFinal={final}
        winner={final && game.awayScore > game.homeScore} />
      <div className="match-metadata">
        <strong className={"match-state" + (showClock ? " match-live" : "")}>{game.statusLabel}</strong>
        {showClock && <span>{[periodName(game.period), formatClock(game.clock)].filter(Boolean).join(" · ")}</span>}
        <time dateTime={game.tipoff || undefined}>{gameDate}</time>
        {game.venue && <small>{game.venue}</small>}
      </div>
      <MatchSide team={home} box={box?.home} score={showScores ? game.homeScore : null} isFinal={final}
        winner={final && game.homeScore > game.awayScore} />
    </section>
  );
}

function GameView({ snapshot, liveGame, visible }) {
  const heading = useRef(null);
  const [tab, setTab] = useState(snapshot?.locallyManaged || (snapshot?.status === "upcoming" && !liveGame) ? "game" : "feed");
  const [feedFinished, setFeedFinished] = useState(false);
  const { box: archivedBox, loading } = useArchivedBox(snapshot);
  const today = dateKey();
  const lookupLive = visible && !feedFinished && !liveGame && !snapshot?.locallyManaged && snapshot?.status !== "final" && !!snapshot?.tipoff &&
    [today, shiftDay(today, -1), shiftDay(today, 1)].includes(dateKey(snapshot.tipoff));
  const scheduleFeed = useFeed("/api/nba/games", lookupLive, 60000);
  const liveSchedule = scheduleFeed.data;
  const providerGame = liveGame ?? liveSchedule?.find((entry) => matchesLiveGame(snapshot, entry));
  const detailFeed = useFeed("/api/nba/games/" + providerGame?.id, visible && !!providerGame, 15000, true);
  const { data, error } = detailFeed;
  useEffect(() => {
    if (data?.status === "final") setFeedFinished(true);
  }, [data?.status]);
  const live = data ?? providerGame;
  const tipoff = snapshot?.tipoff ?? live?.scheduled;
  const past = snapshot?.status === "upcoming" && Date.parse(tipoff) < Date.now();
  const status = live?.status ?? (past ? "unavailable" : snapshot?.status);
  const game = {
    ...snapshot, tipoff, status, statusLabel: statuses[status] ?? "Status unavailable",
    venue: live?.venue ?? snapshot?.venue,
    period: live?.period, clock: live?.clock,
    awayScore: live?.awayScore ?? snapshot?.awayScore, homeScore: live?.homeScore ?? snapshot?.homeScore
  };
  const away = teamFor(snapshot?.awayTeamId, live?.awayAlias, live?.away);
  const home = teamFor(snapshot?.homeTeamId, live?.homeAlias, live?.home);
  const box = archivedBox ?? live?.box;
  const beforeGame = status !== "final" && !["live", "halftime"].includes(status);
  const useSeasonStats = beforeGame || (status !== "final" && !box?.home?.stats && !box?.away?.stats);
  const awayPregame = usePregameTeam(away, game, live?.box?.away, live?.injuries ?? [], live?.awayRoster, useSeasonStats);
  const homePregame = usePregameTeam(home, game, live?.box?.home, live?.injuries ?? [], live?.homeRoster, useSeasonStats);
  const gameDate = Number.isFinite(Date.parse(tipoff)) ? dateFormat.format(new Date(tipoff)) + " PHT" : "Date unavailable";
  const plays = box?.plays ? archivedPlays(box) : live?.plays ?? [];
  const tabs = [["feed", "Feed"], ["game", "Game"], ["away", away.abbreviation], ["home", home.abbreviation]];

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  function handleTabKey(event, index) {
    const next = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length,
      Home: 0, End: tabs.length - 1
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setTab(tabs[next][0]);
    document.getElementById("match-tab-" + tabs[next][0])?.focus();
  }

  return (
    <>
      <div className="match-page-heading">
        <h2 id="game-details-title" ref={heading} tabIndex={-1}>Games</h2>
        <span>{away.abbreviation} at {home.abbreviation}</span>
        {status !== "final" && (providerGame || lookupLive) && (
          <button type="button" className="league-btn matchup-refresh" disabled={detailFeed.loading || scheduleFeed.loading}
            onClick={providerGame ? detailFeed.refresh : scheduleFeed.refresh}>
            {detailFeed.loading || scheduleFeed.loading ? "Refreshing…" : "Refresh"}
          </button>
        )}
      </div>
      <div className="nba-dashboard match-dashboard">
        <div className="nba-main-column">
          <MatchScoreboard game={game} away={away} home={home} box={box} gameDate={gameDate} />
          {snapshot?.locallyManaged ? <p className="muted matchup-update">Locally managed game record.</p> : status !== "final" && <p className="muted matchup-update">
            {data?.updatedAt ? "Last successful feed update " + dateFormat.format(new Date(data.updatedAt)) + " PHT." :
              "Showing saved season data. No verified feed update yet."}
            {(error || scheduleFeed.error || data?.partial) && " Some feed information is unavailable."}
          </p>}
          <div className="match-tabs" role="tablist" aria-label="Game details">
            {tabs.map(([key, label], index) => (
              <button key={key} id={"match-tab-" + key} type="button" role="tab" aria-controls="match-tab-panel"
                aria-selected={tab === key} tabIndex={tab === key ? 0 : -1}
                onKeyDown={(event) => handleTabKey(event, index)} onClick={() => setTab(key)}>{label}</button>
            ))}
          </div>
          <div role="tabpanel" id="match-tab-panel" aria-labelledby={"match-tab-" + tab} tabIndex={0}>
            {tab === "feed" && <GamePlayFeed plays={plays} game={game} away={away} home={home} box={box}
              loading={loading || (!!providerGame && !data && !error)} error={error} />}
            {tab === "game" && (useSeasonStats && !(snapshot?.locallyManaged && status === "live") ?
              <div className="game-summary-stack"><PregameComparison away={awayPregame} home={homePregame} injuriesUpdatedAt={live?.injuriesUpdatedAt} /></div> :
              <GameSummary game={game} away={away} home={home} box={box} gameDate={gameDate} />)}
            {tab === "away" && (useSeasonStats ?
              <PregameTeam data={awayPregame} injuriesUpdatedAt={live?.injuriesUpdatedAt} /> : <TeamBoxScore team={away} box={box?.away} />)}
            {tab === "home" && (useSeasonStats ?
              <PregameTeam data={homePregame} injuriesUpdatedAt={live?.injuriesUpdatedAt} /> : <TeamBoxScore team={home} box={box?.home} />)}
          </div>
        </div>
        <NbaActivityFeed excludeGameId={snapshot?.id} />
      </div>
    </>
  );
}

export default function GameDetailsPage() {
  const section = useRef(null);
  const [selection, setSelection] = useState(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = section.current;
    const open = (event) => setSelection(event.detail);
    const visibility = (event) => setVisible(event.detail);
    node.addEventListener("open-game-detail", open);
    node.addEventListener("visibility-change", visibility);
    return () => {
      node.removeEventListener("open-game-detail", open);
      node.removeEventListener("visibility-change", visibility);
    };
  }, []);
  return (
    <section id="game-details" className="section" ref={section} aria-labelledby="game-details-title">
      <button className="league-btn match-back" id="game-details-back" type="button">← Back</button>
      {selection && visible ? <GameView key={selection.liveGame?.id ?? selection.snapshot.id} {...selection} visible={visible} /> :
        <h2 id="game-details-title">Games</h2>}
    </section>
  );
}
