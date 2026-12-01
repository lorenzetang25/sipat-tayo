import { games, teams } from "../data/basketball.js";

export const teamById = new Map(teams.map((team) => [team.id, team]));
export const gameById = new Map(games.map((game) => [game.id, game]));
const manila = { timeZone: "Asia/Manila" };
const day = new Intl.DateTimeFormat("en-CA", { ...manila, dateStyle: "short" });
export const tipoffTime = new Intl.DateTimeFormat("en-PH", { ...manila, timeStyle: "short" });

export function dateKey(value = new Date()) {
  return day.format(new Date(value));
}

export function shiftDay(date, count) {
  const value = new Date(date + "T12:00:00Z");
  value.setUTCDate(value.getUTCDate() + count);
  return value.toISOString().slice(0, 10);
}

export function navigate(detail) {
  document.dispatchEvent(new CustomEvent("nba-navigate", { detail }));
}

export function normalizeSearch(value) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}
