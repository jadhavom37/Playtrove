const express = require("express");
const { pool } = require("../db");
const { GAME_SELECT, parseId } = require("../lib/gameQueries");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);

/** The signed-in player's saved games and reviews. */
router.get("/", async (req, res) => {
  try {
    const [saved, reviews] = await Promise.all([
      pool.query(
        `${GAME_SELECT}
         JOIN saved_games s ON s.game_id = g.id
         WHERE s.user_id = $1
         ORDER BY s.created_at DESC, g.id DESC`,
        [req.user.id]
      ),
      pool.query(
        `SELECT r.id, r.game_id, r.rating, r.review_text, r.created_at,
                g.title, g.cover_image_url
         FROM reviews r
         JOIN games g ON g.id = r.game_id
         WHERE r.user_id = $1
         ORDER BY r.created_at DESC`,
        [req.user.id]
      ),
    ]);
    return res.json({ saved: saved.rows, reviews: reviews.rows });
  } catch (error) {
    console.error("GET /api/library failed:", error);
    return res.status(500).json({ error: "Failed to load your library" });
  }
});

router.put("/:gameId", async (req, res) => {
  const gameId = parseId(req.params.gameId);
  if (!gameId) {
    return res.status(400).json({ error: "Invalid game id" });
  }

  try {
    await pool.query(
      "INSERT INTO saved_games (user_id, game_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [req.user.id, gameId]
    );
    return res.status(204).end();
  } catch (error) {
    if (error.code === "23503") {
      return res.status(404).json({ error: "Game not found" });
    }
    console.error("PUT /api/library/:gameId failed:", error);
    return res.status(500).json({ error: "Failed to save game" });
  }
});

router.delete("/:gameId", async (req, res) => {
  const gameId = parseId(req.params.gameId);
  if (!gameId) {
    return res.status(400).json({ error: "Invalid game id" });
  }

  try {
    await pool.query("DELETE FROM saved_games WHERE user_id = $1 AND game_id = $2", [
      req.user.id,
      gameId,
    ]);
    return res.status(204).end();
  } catch (error) {
    console.error("DELETE /api/library/:gameId failed:", error);
    return res.status(500).json({ error: "Failed to remove game" });
  }
});

module.exports = router;
