const express = require("express");
const { pool } = require("../db");

const router = express.Router();

router.post("/", async (req, res) => {
  const { game_id, username, rating, review_text } = req.body;

  if (!game_id || !username || !rating || !review_text) {
    return res.status(400).json({ error: "All fields are required" });
  }

  const numericRating = Number(rating);
  if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 10) {
    return res.status(400).json({ error: "Rating must be a number from 1 to 10" });
  }

  try {
    const gameResult = await pool.query("SELECT id FROM games WHERE id = $1", [game_id]);
    if (!gameResult.rows.length) {
      return res.status(404).json({ error: "Game not found" });
    }

    const insertResult = await pool.query(
      `INSERT INTO reviews (game_id, username, rating, review_text)
       VALUES ($1, $2, $3, $4)
       RETURNING id, game_id, username, rating, review_text, created_at`,
      [game_id, username.trim(), numericRating, review_text.trim()]
    );

    return res.status(201).json(insertResult.rows[0]);
  } catch (error) {
    console.error("POST /api/reviews failed:", error);
    return res.status(500).json({ error: "Failed to submit review" });
  }
});

module.exports = router;
