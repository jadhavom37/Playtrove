const MEMORY_MS = 90;

/** Remembers the last moments of a drag, to know how fast it was let go. */
export function createTrail() {
  let points = [];
  return {
    add(time, ...values) {
      points = points.filter((point) => time - point.time <= MEMORY_MS);
      points.push({ time, values });
    },
    /** Change per second for each value; zero when the pointer was held still. */
    speed(time) {
      const recent = points.filter((point) => time - point.time <= MEMORY_MS);
      if (recent.length < 2) {
        return (points[0]?.values ?? [0]).map(() => 0);
      }
      const [first, last] = [recent[0], recent.at(-1)];
      const seconds = Math.max(0.008, (last.time - first.time) / 1000);
      return last.values.map((value, index) => (value - first.values[index]) / seconds);
    },
  };
}
