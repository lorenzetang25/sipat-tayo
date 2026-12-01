import React, { useEffect, useRef, useState } from "react";
import { useFeed } from "../features/nba-feed.js";
import { navigate } from "../features/nba-view.js";

const scheduleUrl = "/api/nba/games";
const dateFormat = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila"
});
const statuses = {
  live: "Live", final: "Final", upcoming: "Upcoming", halftime: "Halftime",
  postponed: "Postponed", delayed: "Delayed", cancelled: "Cancelled",
  suspended: "Suspended", unnecessary: "Unnecessary"
};

function periodLabel(period) {
  if (!period) return "";
  if (period <= 4) return "Q" + period;
  return period === 5 ? "OT" : "OT" + (period - 4);
}

function Scoreboard({ game }) {
  const moment = [periodLabel(game.period), game.clock].filter(Boolean).join(" · ");
  const when = new Date(game.scheduled);
  return (
    <>
      <div className="game-details">
        <strong>{statuses[game.status] ?? "Status unavailable"}</strong>
        {game.status === "live" && moment && <span>{moment}</span>}
        {Number.isFinite(when.getTime()) && <time dateTime={when.toISOString()}>{dateFormat.format(when)} PHT</time>}
      </div>
      <div className="team-row game-team"><span>{game.away ?? "Away team"}</span><strong>{game.awayScore ?? "—"}</strong></div>
      <div className="team-row game-team"><span>{game.home ?? "Home team"}</span><strong>{game.homeScore ?? "—"}</strong></div>
    </>
  );
}

export default function LiveNbaPage() {
  const section = useRef(null);
  const [visible, setVisible] = useState(false);
  const { data, error } = useFeed(scheduleUrl, visible, 60000);

  useEffect(() => {
    const node = section.current;
    const onVisibility = (event) => setVisible(event.detail);
    node.addEventListener("visibility-change", onVisibility);
    return () => {
      node.removeEventListener("visibility-change", onVisibility);
    };
  }, []);

  return (
    <section className="section" id="live-nba" ref={section} aria-labelledby="live-nba-title">
      <h2 className="section-title" id="live-nba-title">Live NBA</h2>
      <p className="muted">Today and yesterday’s NBA games. Open a matchup for live updates.</p>
      {error && <p role="status">{error}{data && " Showing the last update."}</p>}
      {!data && !error && <p role="status">Loading NBA games…</p>}
      {data?.length === 0 && <p>No NBA games are listed for these dates.</p>}
      <div className="cards schedule-games">
        {data?.map((game) => (
          <article className="game-matchup" key={game.id}>
            <Scoreboard game={game} />
            <button className="league-btn game-link" type="button" id={"nba-game-" + game.id}
              aria-label={`View ${game.away} at ${game.home}`}
              onClick={(event) => navigate({ liveGame: game, trigger: event.currentTarget })}>
              {game.status === "live" ? "Follow Live" : "View Game Details"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
