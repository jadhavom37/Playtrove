const express = require("express");
const { pool } = require("../db");
const { ensureGameOfTheDay, getToday } = require("../lib/daily");
const { GAME_SELECT, SORTS, parseId } = require("../lib/gameQueries");
const { readSession } = require("../lib/session");

const router = express.Router();

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 60;
const MAX_REVIEWS = 100;
// These don't let a browser use their covers in 3D, so they're passed through here.
const PASSED_HOSTS = ["img.itch.zone", "images.igdb.com"];
const COVER_TIMEOUT_MS = 8000;
const MAX_COVER_BYTES = 10 * 1024 * 1024;
const MAX_KEPT_COVERS = 20;
const covers = new Map();

// Repeated params (?q=a&q=b) arrive as an array, so only accept strings.
function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function asPositiveInt(value, fallback, max) {
  const number = Number(asString(value));
  return Number.isInteger(number) && number > 0 ? Math.min(number, max) : fallback;
}

function buildFilters(query) {
  const conditions = [];
  const values = [];

  const search = asString(query.q);
  if (search) {
    // Escape LIKE wildcards so "100%" searches for a literal percent sign.
    values.push(`%${search.replace(/[\\%_]/g, "\\$&")}%`);
    const p = `$${values.length}`;
    conditions.push(
      `(g.title ILIKE ${p} OR g.genre ILIKE ${p} OR g.developer ILIKE ${p}
        OR array_to_string(g.tags, ',') ILIKE ${p})`
    );
  }

  const genre = asString(query.genre);
  if (genre) {
    values.push(genre);
    conditions.push(`g.genre = $${values.length}`);
  }

  const tag = asString(query.tag);
  if (tag) {
    values.push(tag);
    conditions.push(`$${values.length} = ANY(g.tags)`);
  }

  const developer = asString(query.developer);
  if (developer) {
    values.push(developer);
    conditions.push(`g.developer = $${values.length}`);
  }

  if (asString(query.playable) === "1") {
    // Browser games only; store pages such as Google Play need an install.
    conditions.push("g.game_url LIKE 'https://%.itch.io/%'");
  }

  return { where: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "", values };
}

router.get("/", async (req, res) => {
  const { where, values } = buildFilters(req.query);
  const sort = asString(req.query.sort);
  const orderBy = Object.hasOwn(SORTS, sort) ? SORTS[sort] : SORTS.critics;
  const limit = asPositiveInt(req.query.limit, DEFAULT_LIMIT, MAX_LIMIT);
  const page = asPositiveInt(req.query.page, 1, 100000);

  try {
    const count = await pool.query(`SELECT COUNT(*)::int AS total FROM games g ${where}`, values);
    const games = await pool.query(
      `${GAME_SELECT} ${where} ORDER BY ${orderBy}, g.id ASC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, (page - 1) * limit]
    );

    const { total } = count.rows[0];
    return res.json({ games: games.rows, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) {
    console.error("GET /api/games failed:", error);
    return res.status(500).json({ error: "Failed to fetch games" });
  }
});

router.get("/genres", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT genre, COUNT(*)::int AS count FROM games GROUP BY genre ORDER BY count DESC, genre ASC"
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("GET /api/games/genres failed:", error);
    return res.status(500).json({ error: "Failed to fetch genres" });
  }
});

/** A handful of random games: the last one is the pick, the rest feed the reel. */
router.get("/random", async (req, res) => {
  const { where, values } = buildFilters(req.query);
  const limit = asPositiveInt(req.query.limit, 1, 20);

  try {
    const result = await pool.query(
      `${GAME_SELECT} ${where} ORDER BY RANDOM() LIMIT $${values.length + 1}`,
      [...values, limit]
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("GET /api/games/random failed:", error);
    return res.status(500).json({ error: "Failed to pick a game" });
  }
});

/** Game of the day: the first request each day picks it, then everyone sees it. */
router.get("/today", async (_req, res) => {
  try {
    const { day, next_at } = await getToday();
    await ensureGameOfTheDay(day);
    const result = await pool.query(
      `${GAME_SELECT} JOIN daily_games d ON d.game_id = g.id WHERE d.day = $1::date`,
      [day]
    );
    return res.json({ game: result.rows[0] || null, next_at });
  } catch (error) {
    console.error("GET /api/games/today failed:", error);
    return res.status(500).json({ error: "Failed to load the game of the day" });
  }
});

/** The cover of a game whose picture host is in PASSED_HOSTS. */
router.get("/:id/cover", async (req, res) => {
  const gameId = parseId(req.params.id);
  if (!gameId) {
    return res.status(400).json({ error: "Invalid game id" });
  }
  try {
    const found = await pool.query("SELECT cover_image_url AS url FROM games WHERE id = $1", [gameId]);
    const url = found.rows[0]?.url;
    const { protocol, hostname } = URL.canParse(url) ? new URL(url) : {};
    if (protocol !== "https:" || !PASSED_HOSTS.includes(hostname)) {
      return res.status(404).json({ error: "No cover here" });
    }
    if (!covers.has(url)) {
      const response = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(COVER_TIMEOUT_MS),
      });
      const type = response.headers.get("content-type") || "";
      const size = Number(response.headers.get("content-length"));
      if (!response.ok || !/^image\/(png|jpeg|webp|gif)$/.test(type) || size > MAX_COVER_BYTES) {
        throw new Error(`Cover answered ${response.status} ${type} ${size}`);
      }
      if (covers.size >= MAX_KEPT_COVERS) {
        covers.delete(covers.keys().next().value);
      }
      covers.set(url, { type, body: Buffer.from(await response.arrayBuffer()) });
    }
    const { type, body } = covers.get(url);
    return res.set("Cache-Control", "public, max-age=86400").type(type).send(body);
  } catch (error) {
    // The browser shows a plain box instead, so this isn't worth an alert.
    console.error("GET /api/games/:id/cover failed:", error.message);
    return res.status(502).json({ error: "The cover didn't load" });
  }
});

router.get("/:id", async (req, res) => {
  const gameId = parseId(req.params.id);
  if (!gameId) {
    return res.status(400).json({ error: "Invalid game id" });
  }

  try {
    const gameResult = await pool.query(`${GAME_SELECT} WHERE g.id = $1`, [gameId]);
    if (!gameResult.rows.length) {
      return res.status(404).json({ error: "Game not found" });
    }
    const game = gameResult.rows[0];

    const [reviews, similar] = await Promise.all([
      pool.query(
        `SELECT id, game_id, user_id, username, rating, review_text, created_at
         FROM reviews
         WHERE game_id = $1
         ORDER BY (user_id = $2) DESC NULLS LAST, created_at DESC
         LIMIT ${MAX_REVIEWS}`,
        // The visitor's own review comes first, so it's never cut off.
        [gameId, readSession(req)?.id ?? null]
      ),
      // Shared tags count once each; the same genre is worth two tags.
      pool.query(
        `SELECT * FROM (
           SELECT s.*,
             (SELECT COUNT(*) FROM unnest(s.tags) t WHERE t = ANY($2::text[]))
               + CASE WHEN s.genre = $3 THEN 2 ELSE 0 END AS match
           FROM (${GAME_SELECT} WHERE g.id <> $1) s
         ) ranked
         WHERE match > 0
         ORDER BY match DESC, critic_score DESC NULLS LAST, id ASC
         LIMIT 6`,
        [gameId, game.tags, game.genre]
      ),
    ]);

    return res.json({
      ...game,
      reviews: reviews.rows,
      similar: similar.rows.map(({ match, ...rest }) => rest),
    });
  } catch (error) {
    console.error("GET /api/games/:id failed:", error);
    return res.status(500).json({ error: "Failed to fetch game details" });
  }
});

module.exports = router;
