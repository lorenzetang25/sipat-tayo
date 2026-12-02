function nbaId(reference) {
  const id = Number(reference);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function availability(status, comment) {
  if (/^out(?:\b|$)/i.test(status ?? "")) return "Out";
  const exact = /^(available|probable|questionable|doubtful)$/i.exec(status ?? "");
  const reported = /\b(?:listed|ruled|designated)(?:\s+\w+){0,2}\s+(?:as\s+)?(available|probable|questionable|doubtful|out)\b/i.exec(comment ?? "");
  const value = (exact?.[1] ?? reported?.[1])?.toLowerCase();
  return value ? value[0].toUpperCase() + value.slice(1) : "Unknown";
}

export function injuryReport(data) {
  return (data.teams ?? []).flatMap((team) => (team.players ?? []).flatMap((player) => {
    const injury = [...(player.injuries ?? [])].sort((a, b) => (b.update_date ?? "").localeCompare(a.update_date ?? ""))[0];
    const id = nbaId(player.reference);
    if (!id || !injury) return [];
    return [{ id, teamId: nbaId(team.reference), name: player.full_name, status: availability(injury.status, injury.comment),
      description: injury.desc ?? null, date: injury.update_date ?? data.date ?? null }];
  }));
}

function fraction(percent) {
  return Number.isFinite(percent) ? percent / 100 : null;
}

function normalizeSide(side, final) {
  if (!side) return null;
  const players = (side.players ?? []).map((player) => {
    const stats = player.statistics ?? {};
    const attempts = stats.field_goals_att;
    const freeThrows = stats.free_throws_att;
    const denominator = Number.isFinite(attempts) && Number.isFinite(freeThrows) ? 2 * (attempts + 0.44 * freeThrows) : 0;
    return {
      id: nbaId(player.reference), name: player.full_name, jersey: player.jersey_number,
      position: player.primary_position ?? player.position, starter: player.starter === true,
      availability: /^(?:inactive\b|dnd\b)/i.test(player.not_playing_reason ?? "") ? "Out" :
        player.active === true ? "Available" : "Unknown",
      reason: player.not_playing_description ?? player.not_playing_reason,
      dnp: final && player.played === false,
      minutes: stats.minutes, points: stats.points, rebounds: stats.rebounds, assists: stats.assists,
      steals: stats.steals, blocks: stats.blocks, plusMinus: stats.pls_min, fgPct: fraction(stats.field_goals_pct),
      fg: [stats.field_goals_made, attempts], three: [stats.three_points_made, stats.three_points_att],
      ft: [stats.free_throws_made, freeThrows], turnovers: stats.turnovers, fouls: stats.personal_fouls,
      offRebounds: stats.offensive_rebounds, defRebounds: stats.defensive_rebounds,
      tsPct: denominator > 0 && Number.isFinite(stats.points) ? stats.points / denominator : null
    };
  }).filter((player) => player.id && player.name);
  const s = side.statistics;
  return {
    id: nbaId(side.reference), score: side.points, wins: side.record?.wins, losses: side.record?.losses,
    players, quarters: Array.isArray(side.scoring) ? [...side.scoring].sort((a, b) => a.sequence - b.sequence).map((quarter) => quarter.points) : undefined,
    stats: s ? {
      fieldGoalsPercentage: fraction(s.field_goals_pct), threePointersPercentage: fraction(s.three_points_pct),
      freeThrowsPercentage: fraction(s.free_throws_pct), reboundsTotal: s.rebounds, reboundsOffensive: s.offensive_rebounds,
      reboundsDefensive: s.defensive_rebounds, assists: s.assists, steals: s.steals, blocks: s.blocks,
      turnovers: s.turnovers, foulsPersonal: s.personal_fouls, pointsInThePaint: s.points_in_paint
    } : undefined
  };
}

export function normalizeSummary(game) {
  const final = game.status === "complete" || game.status === "closed";
  return { away: normalizeSide(game.away, final), home: normalizeSide(game.home, final) };
}

export function normalizeRoster(data) {
  if (!Array.isArray(data.players)) throw new Error("Unexpected roster response.");
  return data.players.filter((player) => !["FA", "RET", "DUP", "DEL"].includes(player.status)).map((player) => ({
    id: nbaId(player.reference), name: player.full_name, jersey: player.jersey_number,
    position: player.primary_position ?? player.position,
    availability: ["IR", "SUS", "NWT", "M-LEAGUE"].includes(player.status) ? "Out" : "Unknown"
  })).filter((player) => player.id && player.name);
}
