export const labels = { upcoming: "Scheduled", live: "Live", final: "Completed" };
export const sections = { overview: "Admin Dashboard", teams: "Manage Teams", players: "Manage Players",
  games: "Manage Games", standings: "Manage Standings", account: "Account Settings" };
export const statFields = [["points", "PPG"], ["rebounds", "RPG"], ["assists", "APG"], ["steals", "SPG"], ["blocks", "BPG"]];
export const fields = {
  teams: [["name", "Team name"], ["abbreviation", "Abbreviation"], ["conference", "Conference", "conference"],
    ["division", "Division", "optional"], ["arena", "Home arena"], ["logo", "Logo URL", "url"]],
  players: [["name", "Player name"], ["teamId", "Team", "team-optional"], ["jersey", "Jersey number", "optional"],
    ["position", "Position", "optional"], ["image", "Photo URL", "url"], ["gamesPlayed", "Games played", "integer"],
    ...statFields.map(([key, label]) => [key, label, "decimal"])],
  games: [["awayTeamId", "Away team", "team"], ["homeTeamId", "Home team", "team"],
    ["tipoff", "Tipoff date and time (PHT)", "datetime-local"], ["venue", "Venue"], ["status", "Game status", "status"],
    ["awayScore", "Away score", "score"], ["homeScore", "Home score", "score"],
    ["awayQuarters", "Away quarter scores (comma-separated)", "periods"],
    ["homeQuarters", "Home quarter scores (comma-separated)", "periods"]]
};

export const date = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" });
export function formValue(record, key, type) {
  const value = record[key] ?? "";
  if (type === "datetime-local" && value) return new Date(Date.parse(value) + 8 * 3_600_000).toISOString().slice(0, 16);
  return Array.isArray(value) ? value.join(", ") : value;
}
