import { teams } from "../data/basketball.js";
import editorial from "../data/nba-editorial-ladders-2026-27.json";
import { currentStandings, standingsSnapshot } from "../data/standings.js";
import { rosterFor } from "./team-profile.js";

const currentPlayers = teams.flatMap((team) => rosterFor(team.id));
const playersById = new Map(currentPlayers.map((player) => [player.id, player]));

export function qualifiesForScoring(player, standing) {
  const teamGames = (standing?.wins ?? 0) + (standing?.losses ?? 0);
  return teamGames > 0 && Number.isFinite(player.points) &&
    player.gamesPlayed >= Math.ceil(teamGames * 7 / 10);
}

const scoringRows = currentPlayers.filter((player) => qualifiesForScoring(player, currentStandings.get(player.teamId)))
  .sort((a, b) => b.points - a.points || b.gamesPlayed - a.gamesPlayed || a.id - b.id)
  .map((player, index) => ({ player, rank: index + 1 }));

function editorialLadder(key, title) {
  const { updated, source, playerIds } = editorial[key];
  return {
    key, title, updated, source, sourceLabel: "NBA.com editorial",
    rows: playerIds.flatMap((id, index) => {
      const player = playersById.get(id);
      return player ? [{ player, rank: index + 1 }] : [];
    })
  };
}

export const rankingSections = [
  editorialLadder("mvp", "MVP Ladder"),
  editorialLadder("rookie", "Rookie Ladder"),
  { key: "scoring", title: "Scoring Leaders", updated: standingsSnapshot.updated,
    source: "https://www.nba.com/stats/help/statminimums", sourceLabel: "NBA scoring minimum", rows: scoringRows }
];
