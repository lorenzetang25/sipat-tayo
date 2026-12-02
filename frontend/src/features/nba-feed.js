import { useEffect, useState } from "react";

export function useFeed(url, active, interval, stopAtFinal = false) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    let timer;

    async function refresh() {
      setLoading(true);
      let complete = false;
      let delay = interval;
      try {
        const response = await fetch(url, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "NBA data is unavailable.");
        if (controller.signal.aborted) return;
        setData(result);
        setError("");
        complete = stopAtFinal && result.status === "final";
        if (result.status === "upcoming") delay = 60000;
      } catch (failure) {
        if (controller.signal.aborted) return;
        setError(failure instanceof SyntaxError || failure instanceof TypeError ?
          "Could not reach the NBA data server." : failure.message);
        delay = Math.max(interval, 30000);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
      if (!complete && !controller.signal.aborted) timer = setTimeout(refresh, delay);
    }

    refresh();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, active, interval, stopAtFinal, attempt]);

  return { data, error, loading: active && loading, refresh: () => setAttempt((previous) => previous + 1) };
}
