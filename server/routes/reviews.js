const express = require("express");
const { pool } = require("../db");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.post("/", authenticate, async (req, res) => {
  const { game_id, rating, review_text } = req.body;

  if (!game_id || !rating || !review_text) {
    return res.status(400).json({ error: "game_id, rating, and review_text are required" });
  }

  const numericRating = Number(rating);
  if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 10) {
    return res.status(400).json({ error: "Rating must be a number from 1 to 10" });
  }

  const username = req.user.username;

  try {
    const gameResult = await pool.query("SELECT id FROM games WHERE id = $1", [game_id]);
    if (!gameResult.rows.length) {
      return res.status(404).json({ error: "Game not found" });
    }

    const insertResult = await pool.query(
      `INSERT INTO reviews (game_id, user_id, username, rating, review_text)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, game_id, user_id, username, rating, review_text, created_at`,
      [game_id, req.user.id, username, numericRating, review_text.trim()]
    );

    return res.status(201).json(insertResult.rows[0]);
  } catch (error) {
    console.error("POST /api/reviews failed:", error);
    return res.status(500).json({ error: "Failed to submit review" });
  }
});

module.exports = router;
