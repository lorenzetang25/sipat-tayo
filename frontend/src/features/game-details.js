import { games, teams } from "../data/basketball.js";
import { dateKey, teamById } from "./nba-view.js";

export function matchesLiveGame(game, live) {
  return Number.isFinite(Date.parse(live.scheduled)) &&
    teamById.get(game.homeTeamId)?.abbreviation === live.homeAlias &&
    teamById.get(game.awayTeamId)?.abbreviation === live.awayAlias &&
    dateKey(game.tipoff) === dateKey(live.scheduled);
}

export function matchingSnapshot(live) {
  return games.find((game) => !game.locallyManaged && matchesLiveGame(game, live));
}

export function teamFor(id, alias, name) {
  return teams.find((team) => team.id === id || (alias && team.abbreviation === alias)) ??
    { id, abbreviation: alias || (name ? name.slice(0, 3).toUpperCase() : "NBA"), name: name || "Team unavailable" };
}

export function periodName(period) {
  if (!period) return "";
  return period <= 4 ? "Q" + period : "OT" + (period === 5 ? "" : period - 4);
}

export function formatClock(clock) {
  const parts = /^PT(\d+)M(\d+(?:\.\d+)?)S$/.exec(clock ?? "");
  if (!parts) return clock ?? "";
  const seconds = Number(parts[2]);
  return Number(parts[1]) + ":" + String(Math.floor(seconds)).padStart(2, "0") +
    (Number(parts[1]) === 0 && seconds % 1 ? "." + parts[2].split(".")[1] : "");
}

export function validPeriods(periods, score) {
  return Array.isArray(periods) && periods.length >= 4 &&
    periods.every((value) => Number.isInteger(value) && value >= 0) &&
    periods.reduce((sum, value) => sum + value, 0) === score;
}

export const teamMetrics = [
  ["fieldGoalsPercentage", "Field goal %", true], ["threePointersPercentage", "Three-point %", true],
  ["freeThrowsPercentage", "Free throw %", true], ["reboundsTotal", "Total rebounds"],
  ["reboundsOffensive", "Offensive rebounds"], ["reboundsDefensive", "Defensive rebounds"],
  ["assists", "Assists"], ["steals", "Steals"], ["blocks", "Blocks"],
  ["turnovers", "Turnovers"], ["foulsPersonal", "Personal fouls"], ["pointsInThePaint", "Points in the paint"]
];

export function statLabel(value, percent = false) {
  if (!Number.isFinite(value)) return "—";
  return percent ? (value * 100).toFixed(1) + "%" : String(value);
}
