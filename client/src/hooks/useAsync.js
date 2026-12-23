import { useCallback, useEffect, useState } from "react";

/**
 * Runs `load` on mount and whenever `key` changes, ignoring late answers from
 * older keys. Previous data stays available while the next request runs.
 */
export function useAsync(load, key = "") {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((previous) => ({ ...previous, error: null, loading: true }));
    load().then(
      (data) => !cancelled && setState({ data, error: null, loading: false }),
      (error) => !cancelled && setState({ data: null, error, loading: false })
    );
    return () => {
      cancelled = true;
    };
    // `load` is recreated every render; `key` says when its inputs changed.
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  return { ...state, reload };
}
