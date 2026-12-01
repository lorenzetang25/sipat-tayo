import React, { useMemo, useState } from "react";
import { games, players, teams } from "../data/basketball.js";
import { dateKey, navigate, normalizeSearch, teamById } from "../features/nba-view.js";

export default function NbaSearch() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const results = useMemo(() => {
    const term = normalizeSearch(query);
    if (term.length < 2) return [];
    const matches = (value) => normalizeSearch(value).includes(term);
    const today = dateKey();
    return [
      ...teams.filter((team) => matches(team.name + " " + team.abbreviation)).slice(0, 3)
        .map((team) => ({ label: team.name, type: "Team", teamId: team.id })),
      ...players.filter((player) => matches(player.name)).slice(0, 3)
        .map((player) => ({ label: player.name, type: "Player", playerName: player.name })),
      ...games.map((game) => {
        const home = teamById.get(game.homeTeamId);
        const away = teamById.get(game.awayTeamId);
        const date = dateKey(game.tipoff);
        return { label: away.abbreviation + " at " + home.abbreviation, type: "Game · " + date,
          search: [away.name, home.name, away.abbreviation + " at " + home.abbreviation, date].join(" "), date, gameId: game.id };
      }).filter((game) => matches(game.search))
        .sort((a, b) => Math.abs(Date.parse(a.date) - Date.parse(today)) - Math.abs(Date.parse(b.date) - Date.parse(today))).slice(0, 3)
    ];
  }, [query]);

  function select(result) {
    navigate(result);
    setOpen(false);
    setQuery("");
  }

  return (
    <form className="nba-search" role="search" onSubmit={(event) => {
      event.preventDefault();
      if (results.length) select(results[0]);
    }} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      <span aria-hidden="true">⌕</span>
      <input type="search" aria-label="Search NBA players, teams, and games" placeholder="Search players, teams, games…"
        value={query} onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); }} />
      {open && query.trim().length >= 2 && (
        <div className="nba-search-results">
          {results.length ? results.map((result) => (
            <button type="button" key={result.gameId ?? result.type + result.label} onClick={() => select(result)}>
              <span>{result.label}</span><small>{result.type}</small>
            </button>
          )) : <p>No matching teams, players, or games.</p>}
        </div>
      )}
    </form>
  );
}
