import snapshot from "./nba-2026-27.json";

export { nba } from "./nba-season.js";
export const { teams, games } = snapshot;
export const players = snapshot.players.map((player) => ({
  ...player,
  image: playerImage(player.id)
}));

export function playerImage(playerId) {
  return "https://cdn.nba.com/headshots/nba/latest/260x190/" + playerId + ".png";
}
