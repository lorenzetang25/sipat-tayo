import React from "react";
import { games } from "../data/basketball.js";
import { dateKey, navigate, teamById } from "../features/nba-view.js";

export default function PredictionsPage() {
  const upcoming = games.filter((game) => game.status === "upcoming" && Date.parse(game.tipoff) > Date.now()).slice(0, 8);
  return (
    <section id="predictions" className="section">
      <h2 className="section-title">Matchup Predictions</h2>
      <p className="muted">These picks favor the team with the higher snapshot win percentage. They are a simple record comparison.</p>
      {!upcoming.length && <p>No upcoming matchups are available in this snapshot.</p>}
      <div className="cards">
        {upcoming.map((game) => {
          const away = teamById.get(game.awayTeamId);
          const home = teamById.get(game.homeTeamId);
          const pick = away.winPct === home.winPct ? null : away.winPct > home.winPct ? away : home;
          return (
            <article className="card" key={game.id}>
              <p className="muted">{dateKey(game.tipoff)} PHT</p>
              <h3>{away.abbreviation} at {home.abbreviation}</h3>
              <p>{away.wins}–{away.losses} vs. {home.wins}–{home.losses}</p>
              <p>{pick ? "Record-based pick: " + pick.name : "Even by win percentage"}</p>
              <button type="button" className="league-btn game-link" onClick={(event) =>
                navigate({ gameId: game.id, trigger: event.currentTarget })}>Game Details</button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
