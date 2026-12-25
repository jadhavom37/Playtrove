const express = require("express");
const { pool } = require("../db");
const { parseId } = require("../lib/gameQueries");
const { createLimiter } = require("../lib/attemptLimiter");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

const ALREADY_REVIEWED = "You have already reviewed this game";
const REPORT_REASONS = ["spam", "abuse", "spoiler", "other"];
const reportLimit = createLimiter({ max: 20, windowMs: 60 * 60 * 1000 });
const reviewLimit = createLimiter({ max: 20, windowMs: 60 * 60 * 1000 });
const MAX_REVIEW_LENGTH = 4000;
const REVIEW_COLUMNS = "id, game_id, user_id, username, rating, review_text, created_at";

function parseReviewBody(body) {
  const reviewText = typeof body.review_text === "string" ? body.review_text.trim() : "";
  const rating = Number(body.rating);

  if (!body.rating || !reviewText) {
    return { error: "rating and review_text are required" };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
    return { error: "Rating must be a whole number from 1 to 10" };
  }
  if (reviewText.length > MAX_REVIEW_LENGTH) {
    return { error: `Reviews can be up to ${MAX_REVIEW_LENGTH} characters` };
  }
  return { rating, reviewText };
}

router.post("/", authenticate, async (req, res) => {
  const { rating, reviewText, error: invalid } = parseReviewBody(req.body);
  if (invalid) {
    return res.status(400).json({ error: invalid });
  }

  const gameId = parseId(req.body.game_id);
  if (!gameId) {
    return res.status(400).json({ error: "Invalid game id" });
  }

  const wait = reviewLimit.take(req.user.id);
  if (wait) {
    return res
      .status(429)
      .set("Retry-After", String(wait))
      .json({ error: "You're posting reviews too quickly. Try again later." });
  }

  try {
    const gameResult = await pool.query("SELECT id FROM games WHERE id = $1", [gameId]);
    if (!gameResult.rows.length) {
      return res.status(404).json({ error: "Game not found" });
    }

    const existing = await pool.query(
      "SELECT 1 FROM reviews WHERE game_id = $1 AND user_id = $2",
      [gameId, req.user.id]
    );
    if (existing.rows.length) {
      return res.status(409).json({ error: ALREADY_REVIEWED });
    }

    const insertResult = await pool.query(
      `INSERT INTO reviews (game_id, user_id, username, rating, review_text)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${REVIEW_COLUMNS}`,
      [gameId, req.user.id, req.user.username, rating, reviewText]
    );

    return res.status(201).json(insertResult.rows[0]);
  } catch (error) {
    // Two simultaneous submissions: the unique index rejects the second.
    if (error.code === "23505") {
      return res.status(409).json({ error: ALREADY_REVIEWED });
    }
    console.error("POST /api/reviews failed:", error);
    return res.status(500).json({ error: "Failed to submit review" });
  }
});

// Both routes below match on user_id, so people can only change their own reviews.
router.put("/:id", authenticate, async (req, res) => {
  const reviewId = parseId(req.params.id);
  if (!reviewId) {
    return res.status(400).json({ error: "Invalid review id" });
  }
  const { rating, reviewText, error: invalid } = parseReviewBody(req.body);
  if (invalid) {
    return res.status(400).json({ error: invalid });
  }

  try {
    const result = await pool.query(
      `UPDATE reviews SET rating = $1, review_text = $2
       WHERE id = $3 AND user_id = $4
       RETURNING ${REVIEW_COLUMNS}`,
      [rating, reviewText, reviewId, req.user.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: "Review not found" });
    }
    return res.json(result.rows[0]);
  } catch (error) {
    console.error("PUT /api/reviews/:id failed:", error);
    return res.status(500).json({ error: "Failed to update review" });
  }
});

router.delete("/:id", authenticate, async (req, res) => {
  const reviewId = parseId(req.params.id);
  if (!reviewId) {
    return res.status(400).json({ error: "Invalid review id" });
  }

  try {
    const result = await pool.query("DELETE FROM reviews WHERE id = $1 AND user_id = $2", [
      reviewId,
      req.user.id,
    ]);
    if (!result.rowCount) {
      return res.status(404).json({ error: "Review not found" });
    }
    return res.status(204).end();
  } catch (error) {
    console.error("DELETE /api/reviews/:id failed:", error);
    return res.status(500).json({ error: "Failed to delete review" });
  }
});

/** Body: { reason }. Moderators see reported reviews; reporting twice counts once. */
router.post("/:id/report", authenticate, async (req, res, next) => {
  const reviewId = parseId(req.params.id);
  if (!reviewId) {
    return res.status(400).json({ error: "Invalid review id" });
  }
  if (!REPORT_REASONS.includes(req.body.reason)) {
    return res.status(400).json({ error: "Pick a reason" });
  }
  const wait = reportLimit.take(req.user.id);
  if (wait) {
    return res
      .status(429)
      .set("Retry-After", String(wait))
      .json({ error: "You've sent a lot of reports. Try again later." });
  }

  try {
    const review = await pool.query("SELECT user_id FROM reviews WHERE id = $1", [reviewId]);
    if (!review.rows.length) {
      return res.status(404).json({ error: "Review not found" });
    }
    if (review.rows[0].user_id === req.user.id) {
      return res.status(400).json({ error: "This is your own review. You can delete it instead." });
    }
    await pool.query(
      `INSERT INTO review_reports (review_id, user_id, reason) VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING`,
      [reviewId, req.user.id, req.body.reason]
    );
    return res.status(204).end();
  } catch (error) {
    // The review was deleted a moment ago.
    if (error.code === "23503") {
      return res.status(404).json({ error: "Review not found" });
    }
    return next(error);
  }
});

module.exports = router;
