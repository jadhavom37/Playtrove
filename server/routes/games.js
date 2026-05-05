const express = require("express");
const { pool } = require("../db");

const router = express.Router();

router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        g.id,
        g.title,
        g.genre,
        g.description,
        g.cover_image_url,
        g.release_year,
        g.game_url,
        ROUND(COALESCE(AVG(r.rating), 0), 1) AS average_rating
      FROM games g
      LEFT JOIN reviews r ON r.game_id = g.id
      GROUP BY g.id
      ORDER BY g.title ASC`
    );

    return res.json(result.rows);
  } catch (error) {
    console.error("GET /api/games failed:", error);
    return res.status(500).json({ error: "Failed to fetch games" });
  }
});

router.get("/search", async (req, res) => {
  const query = (req.query.q || "").trim();

  if (!query) {
    return res.json([]);
  }

  try {
    const result = await pool.query(
      `SELECT 
        g.id,
        g.title,
        g.genre,
        g.description,
        g.cover_image_url,
        g.release_year,
        g.game_url,
        ROUND(COALESCE(AVG(r.rating), 0), 1) AS average_rating
      FROM games g
      LEFT JOIN reviews r ON r.game_id = g.id
      WHERE g.title ILIKE $1 OR g.genre ILIKE $1
      GROUP BY g.id
      ORDER BY g.title ASC`,
      [`%${query}%`]
    );

    return res.json(result.rows);
  } catch (error) {
    console.error("GET /api/games/search failed:", error);
    return res.status(500).json({ error: "Failed to search games" });
  }
});

router.get("/:id", async (req, res) => {
  const gameId = Number(req.params.id);

  if (Number.isNaN(gameId)) {
    return res.status(400).json({ error: "Invalid game id" });
  }

  try {
    const gameResult = await pool.query(
      `SELECT 
        g.id,
        g.title,
        g.genre,
        g.description,
        g.cover_image_url,
        g.release_year,
        g.game_url,
        ROUND(COALESCE(AVG(r.rating), 0), 1) AS average_rating
      FROM games g
      LEFT JOIN reviews r ON r.game_id = g.id
      WHERE g.id = $1
      GROUP BY g.id`,
      [gameId]
    );

    if (!gameResult.rows.length) {
      return res.status(404).json({ error: "Game not found" });
    }

    const reviewsResult = await pool.query(
      `SELECT id, game_id, user_id, username, rating, review_text, created_at
       FROM reviews
       WHERE game_id = $1
       ORDER BY created_at DESC`,
      [gameId]
    );

    return res.json({
      ...gameResult.rows[0],
      screenshots: [
        gameResult.rows[0].cover_image_url,
        `${gameResult.rows[0].cover_image_url}?v=2`,
        `${gameResult.rows[0].cover_image_url}?v=3`,
      ],
      reviews: reviewsResult.rows,
    });
  } catch (error) {
    console.error("GET /api/games/:id failed:", error);
    return res.status(500).json({ error: "Failed to fetch game details" });
  }
});

module.exports = router;
