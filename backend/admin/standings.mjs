export function standingsFor(baseline, originalGames, teams, games) {
  const calculate = (records) => {
    const stats = new Map(teams.map((team) => [team.id, { wins: 0, losses: 0, confWins: 0, confLosses: 0, meetings: new Map() }]));
    const conference = new Map(teams.map((team) => [team.id, team.conference]));
    for (const game of records) {
      if (!/^(002|local-)/.test(game.id) || game.status !== "final" || !Number.isFinite(game.homeScore) ||
        !Number.isFinite(game.awayScore) || game.homeScore === game.awayScore) continue;
      const [winner, loser] = game.homeScore > game.awayScore ? [game.homeTeamId, game.awayTeamId] : [game.awayTeamId, game.homeTeamId];
      const wins = stats.get(winner);
      const losses = stats.get(loser);
      if (!wins || !losses) continue;
      wins.wins++;
      losses.losses++;
      wins.meetings.set(loser, (wins.meetings.get(loser) ?? 0) + 1);
      if (conference.get(winner) === conference.get(loser)) {
        wins.confWins++;
        losses.confLosses++;
      }
    }
    return stats;
  };

  const original = calculate(originalGames);
  const complete = baseline.rows.every((row) => {
    const record = original.get(row.teamId);
    return record?.wins === row.wins && record?.losses === row.losses;
  });
  const stats = calculate(games);
  const pct = (wins, losses) => wins / (wins + losses) || 0;
  const verified = new Map(baseline.rows.map((row) => [row.teamId, row]));
  const rows = [];
  for (const conference of ["East", "West"]) {
    const ranked = teams.filter((team) => team.conference === conference).map((team) => {
      const row = verified.get(team.id);
      const { wins, losses } = complete ? stats.get(team.id) : row ?? stats.get(team.id);
      return { teamId: team.id, wins, losses, winPct: pct(wins, losses), rank: row?.rank ?? Infinity };
    });
    ranked.sort((a, b) => b.winPct - a.winPct || (!complete ? a.rank - b.rank : 0));
    if (complete) {
      for (let first = 0; first < ranked.length;) {
        let end = first + 1;
        while (end < ranked.length && ranked[end].winPct === ranked[first].winPct) end++;
        if (end - first === 2) {
          const [a, b] = ranked.slice(first, end);
          const left = stats.get(a.teamId);
          const right = stats.get(b.teamId);
          const order = (right.meetings.get(a.teamId) ?? 0) - (left.meetings.get(b.teamId) ?? 0) ||
            pct(right.confWins, right.confLosses) - pct(left.confWins, left.confLosses) || a.rank - b.rank;
          if (order > 0) [ranked[first], ranked[first + 1]] = [b, a];
        } else if (end - first > 2) {
          ranked.splice(first, end - first, ...ranked.slice(first, end).sort((a, b) => a.rank - b.rank));
        }
        first = end;
      }
    }
    rows.push(...ranked.map((row, index) => ({ ...row, rank: index + 1 })));
  }
  return { ...baseline, rows, locallyManaged: true, complete };
}
