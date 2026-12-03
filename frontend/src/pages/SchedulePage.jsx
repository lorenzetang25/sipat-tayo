import React from "react";
import { games } from "../data/basketball.js";

export default function SchedulePage() {
  return (
    <section id="schedule" className="section" aria-labelledby="schedule-title">
      <h2 className="section-title" id="schedule-title" tabIndex="-1">Schedule &amp; Results</h2>
      <p className="muted schedule-note">Times are in Philippine time (PHT). For in-progress scores, open Live NBA.</p>
      <div className="schedule-tabs" role="tablist" aria-label="Game status">
        <button className="league-btn" id="schedule-tab-upcoming" type="button" role="tab"
          aria-controls="schedule-games" aria-selected="true" data-game-status="upcoming">Upcoming Games</button>
        <button className="league-btn" id="schedule-tab-final" type="button" role="tab"
          aria-controls="schedule-games" aria-selected="false" tabIndex="-1" data-game-status="final">Recent Results</button>
        {games.some((game) => game.locallyManaged && game.status === "live") &&
          <button className="league-btn" id="schedule-tab-live" type="button" role="tab"
            aria-controls="schedule-games" aria-selected="false" tabIndex="-1" data-game-status="live">Local Live Games</button>}
      </div>
      <div className="controls schedule-filters">
        <div className="control">
          <label htmlFor="schedule-date">Filter by date</label>
          <input id="schedule-date" type="date" />
        </div>
        <button className="league-btn" id="schedule-clear-date" type="button">Clear date</button>
      </div>
      <div className="cards schedule-games" id="schedule-games" role="tabpanel"
        aria-labelledby="schedule-tab-upcoming" aria-live="polite" tabIndex="0"></div>
      <button className="league-btn" id="schedule-more" type="button" hidden>Show More Games</button>
    </section>
  );
}
