import snapshot from "./nba-2026-27.json";

import { localRecords, localStandings } from "./site-data.js";

export { nba } from "./nba-season.js";
const standingsByTeam = new Map(localStandings()?.rows.map((row) => [row.teamId, row]));
export const teams = localRecords("teams", snapshot.teams).map((team) => {
  const row = standingsByTeam.get(team.id);
  return row ? { ...team, wins: row.wins, losses: row.losses, winPct: row.winPct, conferenceRank: row.rank } : team;
});
const originalGames = new Map(snapshot.games.map((game) => [game.id, game]));
const boxFields = ["homeTeamId", "awayTeamId", "homeScore", "awayScore", "homeQuarters", "awayQuarters"];
export const games = localRecords("games", snapshot.games).map((game) => {
  if (!game.locallyManaged) return game;
  const before = originalGames.get(game.id);
  const archiveMismatch = !before || boxFields.some((key) => JSON.stringify(before[key]) !== JSON.stringify(game[key]));
  return { ...game, archiveMismatch };
}).sort((a, b) => Date.parse(a.tipoff) - Date.parse(b.tipoff));
export const players = localRecords("players", snapshot.players).map((player) => ({
  ...player,
  image: player.image ?? (player.id > 0 ? playerImage(player.id) : "")
}));

export function playerImage(playerId) {
  return "https://cdn.nba.com/headshots/nba/latest/260x190/" + playerId + ".png";
}
