import { useEffect, useState } from "react";

export function useArchivedBox(game) {
  const [box, setBox] = useState(null);
  const [loading, setLoading] = useState(game?.status === "final" && !game.archiveMismatch);
  useEffect(() => {
    if (game?.status !== "final" || game.archiveMismatch) return;
    const controller = new AbortController();
    fetch(import.meta.env.BASE_URL + "game-data/" + game.id + ".json", { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (!controller.signal.aborted && data?.id === game.id) setBox(data); })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [game]);
  return { box, loading };
}

export function archivedPlays(box) {
  return box?.plays?.toReversed().map(([id, period, clock, teamId, playerId, type, subType, description, awayScore, homeScore]) =>
    ({ id, period, clock, teamId, playerId, type, subType, description, awayScore, homeScore })) ?? [];
}
