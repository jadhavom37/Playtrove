const express = require("express");
const { pool } = require("../db");
const { ensureMysteryGame, getToday } = require("../lib/daily");
const { GAME_SELECT, parseId } = require("../lib/gameQueries");

const router = express.Router();

const MAX_GUESSES = 6;
const PICTURE_TIMEOUT_MS = 8000;

async function loadMystery() {
  const today = await getToday();
  await ensureMysteryGame(today.day);
  const result = await pool.query(
    `${GAME_SELECT} JOIN daily_guesses d ON d.game_id = g.id WHERE d.day = $1::date`,
    [today.day]
  );
  return { ...today, answer: result.rows[0] || null };
}

/** How one guess compares with the answer. */
function compare(guess, answer) {
  return {
    id: guess.id,
    title: guess.title,
    correct: guess.id === answer.id,
    genre: { value: guess.genre, match: guess.genre === answer.genre },
    year: {
      value: guess.release_year,
      // Which way the answer lies from this guess.
      answer_is: ["earlier", "same", "later"][
        Math.sign(answer.release_year - guess.release_year) + 1
      ],
    },
    shared_tags: guess.tags.filter((tag) => answer.tags.includes(tag)),
  };
}

/** Wrong guesses unlock these one by one, from vague to nearly given away. */
function cluesFor(answer, wrongGuesses) {
  const hidden = answer.title.split(/[:\s]+/).filter((word) => word.length > 3);
  const blurb = hidden.reduce(
    (text, word) => text.replaceAll(new RegExp(word.replace(/\W/g, "\\$&"), "gi"), "…"),
    answer.description
  );
  return [
    { label: "Genre", value: answer.genre },
    { label: "Released", value: String(answer.release_year) },
    { label: "Tags", value: answer.tags.join(", ") },
    { label: "Made by", value: answer.developer || "Unknown" },
    { label: "Description", value: blurb },
  ].slice(0, wrongGuesses);
}

/** Today's puzzle, without anything that gives away the answer. */
router.get("/", async (_req, res) => {
  try {
    const { day, next_at, answer } = await loadMystery();
    if (!answer) {
      return res.status(404).json({ error: "There's no puzzle today" });
    }
    const [number, games] = await Promise.all([
      pool.query("SELECT COUNT(*)::int AS number FROM daily_guesses WHERE day <= $1::date", [day]),
      pool.query("SELECT id, title, release_year FROM games ORDER BY title ASC"),
    ]);
    return res.json({
      day,
      next_at,
      number: number.rows[0].number,
      max_guesses: MAX_GUESSES,
      games: games.rows,
    });
  } catch (error) {
    console.error("GET /api/guess failed:", error);
    return res.status(500).json({ error: "Failed to load today's puzzle" });
  }
});

/**
 * Body: { day, guesses: [gameId, ...] }, all guesses so far. Nothing is stored;
 * the browser keeps its own guesses and sends them again after a refresh.
 */
router.post("/", async (req, res) => {
  const { day: playedDay, guesses } = req.body;
  if (!Array.isArray(guesses) || !guesses.length || guesses.length > MAX_GUESSES) {
    return res.status(400).json({ error: `Send between 1 and ${MAX_GUESSES} guesses` });
  }
  const ids = guesses.map(parseId);
  if (ids.includes(null) || new Set(ids).size !== ids.length) {
    return res.status(400).json({ error: "Guesses must be different games" });
  }

  try {
    const { day, answer } = await loadMystery();
    if (!answer || playedDay !== day) {
      return res.status(409).json({ error: "A new puzzle has started" });
    }
    const found = await pool.query(
      "SELECT id, title, genre, release_year, tags FROM games WHERE id = ANY($1::int[])",
      [ids]
    );
    const byId = new Map(found.rows.map((game) => [game.id, game]));
    if (byId.size !== ids.length) {
      return res.status(400).json({ error: "One of those games isn't in the catalogue" });
    }

    const results = ids.map((id) => compare(byId.get(id), answer));
    const solved = results.some((result) => result.correct);
    const over = solved || results.length === MAX_GUESSES;
    return res.json({
      results,
      solved,
      over,
      clues: cluesFor(answer, results.filter((result) => !result.correct).length),
      answer: over ? answer : null,
    });
  } catch (error) {
    console.error("POST /api/guess failed:", error);
    return res.status(500).json({ error: "Failed to check your guess" });
  }
});

let picture = null;

/** The screenshot, passed through so its address doesn't name the game. */
router.get("/picture", async (_req, res) => {
  try {
    const { day, answer } = await loadMystery();
    if (!answer) {
      return res.status(404).json({ error: "There's no puzzle today" });
    }
    if (picture?.day !== day) {
      const response = await fetch(answer.screenshots[0].replace(".1920x1080.", ".600x338."), {
        signal: AbortSignal.timeout(PICTURE_TIMEOUT_MS),
      });
      const type = response.headers.get("content-type") || "";
      if (!response.ok || !type.startsWith("image/")) {
        throw new Error(`Picture answered ${response.status} ${type}`);
      }
      picture = { day, type, body: Buffer.from(await response.arrayBuffer()) };
    }
    return res.type(picture.type).set("Cache-Control", "no-cache").send(picture.body);
  } catch (error) {
    console.error("GET /api/guess/picture failed:", error.message);
    return res.status(502).json({ error: "The picture couldn't be loaded" });
  }
});

module.exports = router;
