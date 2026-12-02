import snapshot from "./nba-standings-2026-27.json";

export const standingsSnapshot = snapshot;
export const currentStandings = new Map(snapshot.rows.map((row) => [row.teamId, row]));
export const recentStandingsGames = new Map(snapshot.recentGames.map((game) => [game.id, game]));

export function formatRecord(record) {
  return Array.isArray(record) ? record.join("–") : "—";
}
