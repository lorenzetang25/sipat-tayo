import React, { useEffect, useRef, useState } from "react";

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

function useFeed(url, active, interval, stopAtFinal = false) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    let timer;

    async function refresh() {
      let complete = false;
      let delay = interval;
      try {
        const response = await fetch(url, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "NBA data is unavailable.");
        if (controller.signal.aborted) return;
        setData(result);
        setError("");
        complete = stopAtFinal && result.status === "final";
        if (result.status === "upcoming") delay = 60000;
      } catch (failure) {
        if (controller.signal.aborted) return;
        setError(failure instanceof SyntaxError || failure instanceof TypeError ?
          "Could not reach the NBA data server." : failure.message);
        delay = Math.max(interval, 30000);
      }
      if (!complete && !controller.signal.aborted) timer = setTimeout(refresh, delay);
    }

    refresh();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, active, interval, stopAtFinal]);

  return { data, error };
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

function LiveGame({ game, visible, onBack }) {
  const { data, error } = useFeed(scheduleUrl + "/" + game.id, visible, 15000, true);
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);

  return (
    <>
      <button className="league-btn" type="button" onClick={onBack}>Back to NBA games</button>
      <h3 className="section-title" ref={heading} tabIndex={-1}>Game Details</h3>
      <div className="panel game-scoreboard"><Scoreboard game={data ?? game} /></div>
      <h3 className="section-title">Play-by-Play</h3>
      {error && <p role="status">{error}{data && " Showing the last update."}</p>}
      {!data && !error && <p role="status">Loading plays…</p>}
      {data?.plays.length === 0 && <p>No plays are available for this game yet.</p>}
      {data?.plays.length > 0 && (
        <ol className="panel live-plays" aria-label="Newest plays first">
          {data.plays.map((play) => (
            <li key={play.id ?? play.sequence}>
              <strong>{[periodLabel(play.period), play.clock].filter(Boolean).join(" · ")}</strong>
              <span>{play.description}</span>
              {play.awayScore != null && play.homeScore != null && <span>{play.awayScore}–{play.homeScore}</span>}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

export default function LiveNbaPage() {
  const section = useRef(null);
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState(null);
  const trigger = useRef(null);
  const { data, error } = useFeed(scheduleUrl, visible && !selected, 60000);

  useEffect(() => {
    const node = section.current;
    const onVisibility = (event) => setVisible(event.detail);
    const openGame = (event) => setSelected(event.detail);
    node.addEventListener("visibility-change", onVisibility);
    node.addEventListener("open-live-game", openGame);
    return () => {
      node.removeEventListener("visibility-change", onVisibility);
      node.removeEventListener("open-live-game", openGame);
    };
  }, []);

  function showGames() {
    setSelected(null);
    requestAnimationFrame(() => document.getElementById(trigger.current)?.focus());
  }

  return (
    <section className="section" id="live-nba" ref={section} aria-labelledby="live-nba-title">
      <h2 className="section-title" id="live-nba-title">Live NBA</h2>
      {selected ? <LiveGame key={selected.id} game={selected} visible={visible} onBack={showGames} /> : (
        <>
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
                  onClick={(event) => { trigger.current = event.currentTarget.id; setSelected(game); }}>
                  {game.status === "live" ? "Follow Live" : "View Game Details"}
                </button>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
