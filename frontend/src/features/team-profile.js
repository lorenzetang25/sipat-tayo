import { games, players, teams } from "../data/basketball.js";
import { recentStandingsGames, standingsSnapshot } from "../data/standings.js";
import profileData from "../data/nba-team-profile-2026-27.json";
import { teamById } from "./nba-view.js";

export const teamBios = profileData.bios;
export const archivedGameIds = new Set(games.filter((game) => game.status === "final" && !game.archiveMismatch).map((game) => game.id));
const seasonGames = [...new Map([...games, ...recentStandingsGames.values()].map((game) => [game.id, game])).values()];

export function matchupFor(game, teamId) {
  const home = game.homeTeamId === teamId;
  const opponent = teamById.get(home ? game.awayTeamId : game.homeTeamId);
  const result = game.status === "final" && Number.isFinite(game.homeScore) && Number.isFinite(game.awayScore);
  const differential = result ? (game.homeScore - game.awayScore) * (home ? 1 : -1) : null;
  return { game, home, opponent, differential };
}

export const schedulesByTeam = new Map(teams.map((team) => [
  team.id, seasonGames.filter((game) => game.awayTeamId === team.id || game.homeTeamId === team.id)
    .map((game) => matchupFor(game, team.id))
    .sort((a, b) => Date.parse(b.game.tipoff) - Date.parse(a.game.tipoff))
]));

export const splitOptions = [
  ["season", "Overall season"], ["home", "Home games"], ["away", "Away games"],
  ["last5", "Last 5 games"], ["last10", "Last 10 games"], ["wins", "Wins"], ["losses", "Losses"]
];

export const teamStatGroups = [
  ["Offense", [
    ["ppg", "PPG"], ["fg", "FG%", "percent"], ["three", "3FG%", "percent"],
    ["ft", "FT%", "percent"], ["assists", "AST"], ["turnovers", "TO", "lower"]
  ]],
  ["Defense", [
    ["oppPpg", "OPPG", "lower"], ["oppFg", "OFG%", "percent-lower"], ["oppThree", "O3FG%", "percent-lower"],
    ["blocks", "BLK"], ["steals", "STL"], ["rebounds", "REB"]
  ]]
];

const ratio = (made, attempts) => attempts > 0 ? made / attempts : null;
const splitFilters = {
  season: (list) => list,
  home: (list) => list.filter((row) => row.home),
  away: (list) => list.filter((row) => !row.home),
  last5: (list) => list.slice(0, 5),
  last10: (list) => list.slice(0, 10),
  wins: (list) => list.filter((row) => row.differential > 0),
  losses: (list) => list.filter((row) => row.differential < 0)
};

function aggregate(teamId, split) {
  const completed = schedulesByTeam.get(teamId).filter((row) => row.differential !== null);
  const list = splitFilters[split](completed).filter(({ game }) => !game.archiveMismatch && profileData.gameLines[game.id]);
  if (!list.length) return { count: 0 };
  const own = Array(11).fill(0);
  const other = Array(11).fill(0);
  let points = 0;
  let opponentPoints = 0;
  for (const { game, home } of list) {
    const [awayLine, homeLine] = profileData.gameLines[game.id];
    (home ? homeLine : awayLine).forEach((value, index) => { own[index] += value; });
    (home ? awayLine : homeLine).forEach((value, index) => { other[index] += value; });
    points += home ? game.homeScore : game.awayScore;
    opponentPoints += home ? game.awayScore : game.homeScore;
  }
  const count = list.length;
  return {
    count, ppg: points / count, oppPpg: opponentPoints / count,
    fg: ratio(own[0], own[1]), three: ratio(own[2], own[3]), ft: ratio(own[4], own[5]),
    assists: own[6] / count, turnovers: own[7] / count, blocks: own[8] / count,
    steals: own[9] / count, rebounds: own[10] / count,
    oppFg: ratio(other[0], other[1]), oppThree: ratio(other[2], other[3])
  };
}

const splitCache = new Map();

export function leagueStats(split) {
  if (!splitCache.has(split)) {
    splitCache.set(split, new Map(teams.map((team) => [team.id, aggregate(team.id, split)])));
  }
  return splitCache.get(split);
}

export function rankValue(value, values, lower = false) {
  if (!Number.isFinite(value)) return null;
  return 1 + values.filter((other) => Number.isFinite(other) && (lower ? other < value : other > value)).length;
}

const daysBefore = (days) => Date.parse(standingsSnapshot.updated + "T00:00:00+08:00") - (days - 1) * 86400000;

export function performanceRanks(teamId) {
  return [[7, "7-DAY"], [30, "30-DAY"], [null, "SEASON"]].map(([days, label]) => {
    const averages = new Map(teams.map((team) => {
      const rows = schedulesByTeam.get(team.id).filter((row) =>
        row.differential !== null && (!days || Date.parse(row.game.tipoff) >= daysBefore(days)));
      return [team.id, rows.length ? rows.reduce((sum, row) => sum + row.differential, 0) / rows.length : null];
    }));
    return [label, rankValue(averages.get(teamId), [...averages.values()])];
  });
}

export function seasonStatsFor(player) {
  const line = profileData.playerTotals[player.id];
  if (!line) return player;
  const [gp, seconds, points, rebounds, assists, steals, blocks, fgm, fga, threeM, threeA, ftm, fta] = line;
  return {
    ...player, gamesPlayed: gp, minutes: seconds / 60 / gp, points: points / gp, rebounds: rebounds / gp,
    assists: assists / gp, steals: steals / gp, blocks: blocks / gp,
    fg: ratio(fgm, fga), three: ratio(threeM, threeA), ft: ratio(ftm, fta),
    ...(player.locallyManaged ? player : {})
  };
}

export function rosterFor(teamId) {
  return players.filter((player) => player.teamId === teamId).map(seasonStatsFor);
}
