function invalid(message) {
  throw Object.assign(new Error(message), { status: 400 });
}

function text(value, label, optional = false) {
  if (typeof value !== "string" || value.length > 250 || (!optional && !value.trim())) invalid(label + " is required.");
  return value.trim();
}

function number(value, label, integer = false) {
  const parsed = typeof value === "number" || (typeof value === "string" && value.trim()) ? Number(value) : NaN;
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 999 || (integer && !Number.isInteger(parsed))) invalid(label + " is invalid.");
  return parsed;
}

function image(value) {
  const url = text(value ?? "", "Image URL", true);
  if (url && !URL.canParse(url)) invalid("Image must be an HTTPS URL.");
  if (url && new URL(url).protocol !== "https:") invalid("Image must be an HTTPS URL.");
  return url;
}

export function validate(entity, input, existing, getTeam) {
  if (!input || typeof input !== "object" || Array.isArray(input)) invalid("Invalid record.");
  if (entity === "teams") {
    const abbreviation = text(input.abbreviation, "Abbreviation").toUpperCase();
    if (!/^[A-Z0-9]{2,4}$/.test(abbreviation)) invalid("Use a two- to four-character abbreviation.");
    if (!["East", "West"].includes(input.conference)) invalid("Choose a conference.");
    return { ...existing, leagueId: "nba", name: text(input.name, "Name"), abbreviation,
      conference: input.conference, division: text(input.division ?? "", "Division", true),
      arena: text(input.arena, "Arena"), logo: image(input.logo) };
  }
  const team = (value, optional = false) => {
    if (optional && (value == null || value === "")) return null;
    const id = Number(value);
    if (!Number.isSafeInteger(id) || !getTeam(id)) invalid("Choose an existing team.");
    return id;
  };
  if (entity === "players") {
    const stat = (key, integer = false) => input[key] == null || input[key] === "" ? null : number(input[key], key, integer);
    return { ...existing, name: text(input.name, "Name"), teamId: team(input.teamId, true),
      jersey: text(String(input.jersey ?? ""), "Jersey", true), position: text(input.position ?? "", "Position", true),
      image: input.image == null ? existing?.image : image(input.image) || null, gamesPlayed: stat("gamesPlayed", true),
      ...Object.fromEntries(["points", "rebounds", "assists", "steals", "blocks"].map((key) => [key, stat(key)])) };
  }
  const homeTeamId = team(input.homeTeamId);
  const awayTeamId = team(input.awayTeamId);
  if (homeTeamId === awayTeamId) invalid("Choose two different teams.");
  if (!["upcoming", "live", "final"].includes(input.status)) invalid("Choose a game status.");
  const time = typeof input.tipoff === "string" && /T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(input.tipoff) ? Date.parse(input.tipoff) : NaN;
  if (!Number.isFinite(time)) invalid("Enter a valid tipoff date and time.");
  const result = { ...existing, leagueId: "nba", homeTeamId, awayTeamId, tipoff: new Date(time).toISOString(),
    venue: text(input.venue, "Venue"), status: input.status };
  const scores = ["home", "away"].map((side) => {
    const score = input[side + "Score"];
    const periods = input[side + "Quarters"];
    if (periods != null && (!Array.isArray(periods) || periods.length > 20)) invalid("Enter up to 20 quarter and overtime scores.");
    const quarters = (periods ?? []).map((value) => number(value, "Quarter score", true));
    const total = input.status === "upcoming" || ((score == null || score === "") && input.status === "live")
      ? null : number(score, "Score", true);
    if (quarters.length && (total === null || quarters.reduce((a, b) => a + b, 0) !== total)) invalid("Quarter scores must add up to the total.");
    if (input.status === "final" && quarters.length && quarters.length < 4) invalid("Completed games need at least four quarters when quarter scores are supplied.");
    result[side + "Score"] = total;
    result[side + "Quarters"] = quarters;
    return quarters.length;
  });
  if (scores[0] !== scores[1]) invalid("Enter the same number of periods for each team.");
  if (input.status === "final" && result.homeScore === result.awayScore) invalid("A completed game cannot end in a tie.");
  if (existing && (existing.homeTeamId !== homeTeamId || existing.awayTeamId !== awayTeamId ||
    existing.homeScore !== result.homeScore || existing.awayScore !== result.awayScore || result.status !== "final")) {
    result.performers = [];
  }
  return result;
}
