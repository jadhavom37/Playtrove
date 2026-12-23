const SWEEP_MS = 10 * 60 * 1000;

/**
 * Counts attempts per key in memory, so counts reset when the server restarts
 * and aren't shared between several servers.
 */
function createLimiter({ max, windowMs }) {
  const entries = new Map();

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of entries) {
      if (entry.resetAt <= now) {
        entries.delete(key);
      }
    }
  }, SWEEP_MS);
  sweep.unref();

  return {
    /** Counts one attempt. Returns the seconds to wait, or 0 if it may go ahead. */
    take(key) {
      const now = Date.now();
      let entry = entries.get(key);
      if (!entry || entry.resetAt <= now) {
        entry = { count: 0, resetAt: now + windowMs };
        entries.set(key, entry);
      }
      if (entry.count >= max) {
        return Math.ceil((entry.resetAt - now) / 1000);
      }
      entry.count += 1;
      return 0;
    },
    /** Takes back one attempt that turned out to be fine. */
    giveBack(key) {
      const entry = entries.get(key);
      if (entry) {
        entry.count = Math.max(0, entry.count - 1);
      }
    },
    clear: (key) => entries.delete(key),
  };
}

module.exports = { createLimiter };
