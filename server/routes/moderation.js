const express = require("express");
const { pool } = require("../db");
const { parseId } = require("../lib/gameQueries");
const { authenticate, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate, requireAdmin);

/** Reported reviews, the most reported first. */
router.get("/", async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT r.id, r.game_id, r.username, r.rating, r.review_text, r.created_at,
              g.title, COUNT(*)::int AS reports, ARRAY_AGG(DISTINCT p.reason) AS reasons
       FROM review_reports p
       JOIN reviews r ON r.id = p.review_id
       JOIN games g ON g.id = r.game_id
       GROUP BY r.id, g.title
       ORDER BY reports DESC, r.id ASC
       LIMIT 100`
    );
    return res.json(result.rows);
  } catch (error) {
    return next(error);
  }
});

/** Runs `sql` for the review in the address, and answers 404 if nothing matched. */
const changeReview = (sql) => async (req, res, next) => {
  const reviewId = parseId(req.params.reviewId);
  if (!reviewId) {
    return res.status(400).json({ error: "Invalid review id" });
  }
  try {
    const result = await pool.query(sql, [reviewId]);
    if (!result.rowCount) {
      return res.status(404).json({ error: "Review not found" });
    }
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
};

router.delete("/:reviewId/review", changeReview("DELETE FROM reviews WHERE id = $1"));
router.delete("/:reviewId/reports", changeReview("DELETE FROM review_reports WHERE review_id = $1"));

module.exports = router;
