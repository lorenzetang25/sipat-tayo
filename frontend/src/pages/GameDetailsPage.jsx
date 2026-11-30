import React from "react";

export default function GameDetailsPage() {
  return (
    <section id="game-details" className="section" aria-labelledby="game-details-title">
      <button className="league-btn" id="game-details-back" type="button">Back</button>
      <h2 className="section-title" id="game-details-title" tabIndex="-1">Game Details</h2>
      <p className="muted schedule-note">Times are in Philippine time (PHT).</p>
      <div className="panel game-scoreboard" id="game-overview"></div>
      <div id="game-box-score" hidden>
        <h3 className="section-title" id="game-quarters-title">Quarter-by-Quarter Scores</h3>
        <div id="game-quarters"></div>
        <h3 className="section-title">Top Performers</h3>
        <div className="cards" id="game-performers"></div>
      </div>
    </section>
  );
}
