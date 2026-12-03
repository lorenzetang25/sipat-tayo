import snapshot from "./nba-standings-2026-27.json";

import { localStandings } from "./site-data.js";

export const standingsSnapshot = localStandings(snapshot);
export const currentStandings = new Map(standingsSnapshot.rows.map((row) => [row.teamId, row]));
export const recentStandingsGames = new Map(standingsSnapshot.recentGames.map((game) => [game.id, game]));

export function formatRecord(record) {
  return Array.isArray(record) ? record.join("–") : "—";
}
