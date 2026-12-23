const { pool } = require("../db");

// Daily games change at midnight here, daylight saving included.
const TIME_ZONE = "America/New_York";
const PUZZLE_MIN_SCORE = 80;

/** Today's date as YYYY-MM-DD, and when the next day starts. */
async function getToday() {
  const result = await pool.query(
    `SELECT today::text AS day, (today + 1)::timestamp AT TIME ZONE $1 AS next_at
     FROM (SELECT (NOW() AT TIME ZONE $1)::date AS today) d`,
    [TIME_ZONE]
  );
  return result.rows[0];
}

/**
 * Makes sure `table` has a game for `day`. Games not used yet go first, then
 * whichever was used longest ago. `condition` is trusted SQL, never user input.
 * If two requests race to pick, the first insert wins and both read it.
 */
async function ensurePick(table, day, condition) {
  await pool.query(
    `INSERT INTO ${table} (day, game_id)
     SELECT $1::date, g.id
     FROM games g
     LEFT JOIN (
       SELECT game_id, MAX(day) AS last_day FROM ${table} GROUP BY game_id
     ) d ON d.game_id = g.id
     WHERE ${condition}
       AND NOT EXISTS (SELECT 1 FROM ${table} WHERE day = $1::date)
     ORDER BY d.last_day ASC NULLS FIRST, RANDOM()
     LIMIT 1
     ON CONFLICT DO NOTHING`,
    [day]
  );
}

const ensureGameOfTheDay = (day) =>
  ensurePick("daily_games", day, "cardinality(g.screenshots) > 0");

/** The mystery game: well known, and never today's game of the day. */
async function ensureMysteryGame(day) {
  await ensureGameOfTheDay(day);
  await ensurePick(
    "daily_guesses",
    day,
    `cardinality(g.screenshots) > 0 AND g.critic_score >= ${PUZZLE_MIN_SCORE}
     AND g.id NOT IN (SELECT game_id FROM daily_games WHERE day = $1::date)`
  );
}

module.exports = { getToday, ensureGameOfTheDay, ensureMysteryGame };
