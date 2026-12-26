/** How far along `value` is between `from` and `to`, as 0 to 1. */
export const between = (value, from, to) => Math.min(1, Math.max(0, (value - from) / (to - from)));

/** Starts and stops gently. */
export const smooth = (value) => value * value * (3 - 2 * value);
