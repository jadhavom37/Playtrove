/** Columns every game listing returns, with rating figures from reviews. */
const GAME_SELECT = `
  SELECT
    g.id, g.title, g.genre, g.description, g.cover_image_url, g.release_year,
    g.game_url, g.steam_app_id, g.developer, g.critic_score, g.tags, g.screenshots,
    r.average_rating, COALESCE(r.review_count, 0) AS review_count
  FROM games g
  LEFT JOIN (
    SELECT game_id, ROUND(AVG(rating), 1) AS average_rating, COUNT(*)::int AS review_count
    FROM reviews
    GROUP BY game_id
  ) r ON r.game_id = g.id`;

/** Whitelisted ORDER BY clauses; never build these from user input. */
const SORTS = {
  critics: "g.critic_score DESC NULLS LAST, g.title ASC",
  players: "r.average_rating DESC NULLS LAST, r.review_count DESC NULLS LAST, g.title ASC",
  newest: "g.release_year DESC, g.title ASC",
  oldest: "g.release_year ASC, g.title ASC",
  title: "g.title ASC",
};

const MAX_ID = 2147483647;

/** Returns a valid Postgres INT id, or null. */
function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= MAX_ID ? id : null;
}

module.exports = { GAME_SELECT, SORTS, parseId };
