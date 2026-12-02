import { injuryReport, normalizeRoster, normalizeSummary } from "./nba-matchup.mjs";

const scheduleDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"
});

function datePaths(date) {
  const parts = Object.fromEntries(scheduleDate.formatToParts(date).map(({ type, value }) => [type, value]));
  const leagueDay = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
  return [leagueDay, leagueDay - 86400000].map((day) => new Date(day).toISOString().slice(0, 10).replaceAll("-", "/"));
}

function gameStatus(status) {
  if (["complete", "closed"].includes(status)) return "final";
  if (status === "inprogress") return "live";
  if (["scheduled", "created", "time-tbd"].includes(status)) return "upcoming";
  return status || "unknown";
}

function gameCard(game) {
  return {
    id: game.id,
    status: gameStatus(game.status),
    scheduled: game.scheduled,
    venue: game.venue?.name,
    away: game.away?.name,
    home: game.home?.name,
    awayAlias: game.away?.alias,
    homeAlias: game.home?.alias,
    awayTeamId: Number(game.away?.reference) || null,
    homeTeamId: Number(game.home?.reference) || null,
    awayProviderId: game.away?.id,
    homeProviderId: game.home?.id,
    awayScore: game.away?.points ?? game.away_points ?? null,
    homeScore: game.home?.points ?? game.home_points ?? null
  };
}

export function normalizePlayByPlay(game, fallback) {
  const plays = [...(game.periods ?? game.quarters ?? []), ...(game.overtimes ?? [])]
    .flatMap((period) => (period.events ?? []).map((event) => {
      const player = event.statistics?.find((entry) => entry.player)?.player;
      const reference = Number(player?.reference);
      return {
        id: event.id,
        sequence: event.sequence ?? event.number ?? 0,
        period: period.sequence ?? period.number,
        clock: event.clock_decimal ?? event.clock,
        description: event.description,
        type: event.event_type,
        teamAlias: event.attribution?.alias ?? event.possession?.alias,
        playerId: Number.isSafeInteger(reference) && reference > 0 ? reference : null,
        playerName: player?.full_name,
        awayScore: event.away_points,
        homeScore: event.home_points
      };
    })).sort((a, b) => b.sequence - a.sequence);
  const latest = plays[0];
  const lastScore = plays.find((play) => Number.isInteger(play.homeScore) && Number.isInteger(play.awayScore));
  const card = gameCard(game);
  const halftime = card.status === "live" && Math.max(game.quarter ?? 0, latest?.period ?? 0) === 2 &&
    /end of (?:the )?2nd (?:quarter|period)|halftime/i.test(latest?.description ?? "");

  return {
    id: fallback.id,
    status: halftime ? "halftime" : game.status ? card.status : fallback.status,
    scheduled: card.scheduled ?? fallback.scheduled,
    venue: card.venue ?? fallback.venue,
    home: card.home ?? fallback.home,
    away: card.away ?? fallback.away,
    homeAlias: card.homeAlias ?? fallback.homeAlias,
    awayAlias: card.awayAlias ?? fallback.awayAlias,
    homeScore: card.homeScore ?? lastScore?.homeScore ?? fallback.homeScore,
    awayScore: card.awayScore ?? lastScore?.awayScore ?? fallback.awayScore,
    period: Math.max(game.quarter ?? 0, latest?.period ?? 0),
    clock: game.clock_decimal ?? game.clock ?? latest?.clock,
    plays: plays.filter((play) => play.description)
  };
}

export function createNbaFeed({ apiKey, accessLevel = "trial", fetchData = fetch, now = Date.now } = {}) {
  const cache = new Map();
  const inflight = new Map();

  function cached(path, duration, load) {
    const entry = cache.get(path);
    if (entry?.expires > now()) return Promise.resolve(entry.value);
    if (inflight.has(path)) return inflight.get(path);
    const request = Promise.resolve().then(load).then((value) => {
      // Keep the cache bounded as dates and game IDs change.
      if (cache.size >= 128) cache.delete(cache.keys().next().value);
      cache.set(path, { expires: now() + duration(value), value });
      return value;
    }).finally(() => inflight.delete(path));
    inflight.set(path, request);
    return request;
  }

  async function provider(path) {
    if (!apiKey) throw Object.assign(new Error("Live NBA data requires a server-side API key."), { status: 503 });
    const response = await fetchData(`https://api.sportradar.com/nba/${accessLevel}/v8/en/${path}.json`, {
      headers: { "x-api-key": apiKey },
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error("The NBA feed is temporarily unavailable.");
    return response.json();
  }

  async function schedule() {
    const today = now();
    const days = await Promise.all(datePaths(new Date(today)).map((date) =>
      cached("schedule:" + date, () => 60000, async () => {
        const data = await provider(`games/${date}/schedule`);
        if (!Array.isArray(data.games)) throw new Error("Unexpected schedule response.");
        return data.games.filter((game) => game.id && !game.deleted).map(gameCard);
      })
    ));
    const unique = new Map(days.flat().map((game) => [game.id, game]));
    return [...unique.values()].sort((a, b) => {
      const priority = { live: 0, upcoming: 1, final: 2 };
      return (priority[a.status] ?? 3) - (priority[b.status] ?? 3) ||
        (a.status === "final" ? Date.parse(b.scheduled) - Date.parse(a.scheduled) :
          Date.parse(a.scheduled) - Date.parse(b.scheduled));
    });
  }

  async function details(id) {
    const game = (await schedule()).find((entry) => entry.id === id);
    if (!game) throw Object.assign(new Error("Game not found on the current schedule."), { status: 404 });
    return cached("game:" + id, (data) => data.status === "final" ? 600000 : data.status === "upcoming" ? 60000 : 15000, async () => {
      const beforeTipoff = game.status === "upcoming" && Date.parse(game.scheduled) > now();
      const day = Number.isFinite(Date.parse(game.scheduled)) ? datePaths(new Date(game.scheduled))[0] : null;
      const result = (data) => data.game ? { ...data, ...data.game } : data;
      const roster = (teamId) => game.status !== "final" && /^[a-f0-9-]{36}$/i.test(teamId ?? "") ?
        cached("team:" + teamId, () => 14400000, async () => normalizeRoster(await provider(`teams/${teamId}/profile`))) : null;
      const [summary, playByPlay, injuries, awayRoster, homeRoster] = await Promise.allSettled([
        provider(`games/${id}/summary`).then(result),
        beforeTipoff ? null : provider(`games/${id}/pbp`).then(result),
        game.status === "final" || !day ? null : cached("injuries:" + day, () => 300000, async () => ({
          players: injuryReport(await provider(`league/${day}/daily_injuries`)),
          updatedAt: new Date(now()).toISOString()
        })),
        roster(game.awayProviderId), roster(game.homeProviderId)
      ]);
      const summaryData = summary.value;
      const playData = playByPlay.value;
      if (!beforeTipoff && !summaryData && !playData) throw new Error("Game updates are temporarily unavailable.");
      const current = playData ? normalizePlayByPlay(playData, game) :
        summaryData ? normalizePlayByPlay(summaryData, game) : { ...game, plays: [] };
      const box = summaryData ? normalizeSummary(summaryData) : null;
      if (summaryData && ["complete", "closed"].includes(summaryData.status)) {
        current.status = "final";
        current.homeScore = box.home?.score ?? current.homeScore;
        current.awayScore = box.away?.score ?? current.awayScore;
      }
      const teamIds = [box?.home?.id ?? game.homeTeamId, box?.away?.id ?? game.awayTeamId].filter(Boolean);
      return {
        ...current, box, awayRoster: awayRoster.value, homeRoster: homeRoster.value,
        injuries: injuries.value?.players.filter((player) => teamIds.includes(player.teamId)) ?? [],
        injuriesUpdatedAt: injuries.value?.updatedAt ?? null,
        updatedAt: summaryData || playData || injuries.value ? new Date(now()).toISOString() : null,
        partial: [summary, injuries, playByPlay, awayRoster, homeRoster].some((feed) => feed.status === "rejected")
      };
    });
  }

  return { schedule, details };
}
