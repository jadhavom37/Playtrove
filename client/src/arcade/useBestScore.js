import { useCallback, useState } from "react";
import { readStored, writeStored } from "../lib/storage";

/** Best score kept in this browser. Pass lowerIsBetter for turns or time. */
export function useBestScore(game, lowerIsBetter = false) {
  const key = `playtrove_best_${game}`;
  const [best, setBest] = useState(() => {
    const stored = Number(readStored(key));
    return stored > 0 ? stored : null;
  });

  const submit = useCallback(
    (score) => {
      setBest((current) => {
        const beats = current === null || (lowerIsBetter ? score < current : score > current);
        if (score <= 0 || !beats) {
          return current;
        }
        writeStored(key, String(score));
        return score;
      });
    },
    [key, lowerIsBetter]
  );
  return [best, submit];
}
