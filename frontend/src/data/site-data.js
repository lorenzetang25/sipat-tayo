let changes = {};

export async function loadSiteData() {
  try {
    const response = await fetch("/api/site-data", { signal: AbortSignal.timeout(2500) });
    if (response.ok) changes = await response.json();
  } catch {
    // The built-in NBA snapshot is also available on static deployments.
  }
}

export function localRecords(entity, original) {
  const { updated = [], deleted = [] } = changes[entity] ?? {};
  const overrides = new Map(updated.map((record) => [record.id, { ...record, locallyManaged: true }]));
  const hidden = new Set(deleted);
  return [...original.filter((record) => !hidden.has(record.id) && !overrides.has(record.id)), ...overrides.values()];
}

export function localStandings(snapshot) {
  const data = changes.standings;
  if (!data) return snapshot;
  const changedGames = new Set([...(changes.games?.deleted ?? []), ...(changes.games?.updated ?? []).map((game) => game.id)]);
  const removedTeams = new Set(changes.teams?.deleted ?? []);
  const recentGames = (snapshot?.recentGames ?? []).filter((game) => !changedGames.has(game.id) &&
    !removedTeams.has(game.homeTeamId) && !removedTeams.has(game.awayTeamId));
  return { ...data, recentGames };
}

export const hasLocalChanges = () => Boolean(changes.standings);
