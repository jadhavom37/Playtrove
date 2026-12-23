const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../db");
const { createLimiter } = require("../lib/attemptLimiter");
const { passwordProblem } = require("../lib/passwordRules");
const { endSession, readSession, startSession } = require("../lib/session");

const router = express.Router();

const SALT_ROUNDS = 10;
const MINUTE = 60 * 1000;
const USERNAME = /^[\p{L}\p{N} _.-]+$/u;

// Each login attempt counts against all three; a success is taken back.
const loginLimits = [
  { keyOf: (ip, name) => `${ip} ${name}`, limiter: createLimiter({ max: 5, windowMs: 15 * MINUTE }) },
  { keyOf: (ip) => ip, limiter: createLimiter({ max: 30, windowMs: 15 * MINUTE }) },
  // Guessing at one account from many addresses.
  { keyOf: (_ip, name) => name, limiter: createLimiter({ max: 50, windowMs: 15 * MINUTE }) },
];
const registerLimit = createLimiter({ max: 10, windowMs: 60 * MINUTE });

// Compared against when a username doesn't exist, so both cases take as long.
const DUMMY_HASH = bcrypt.hashSync("no account has this password", SALT_ROUNDS);

/** Non-string values become "" so they fail the "required" checks. */
function asString(value) {
  return typeof value === "string" ? value : "";
}

function tooMany(res, seconds) {
  const minutes = Math.ceil(seconds / 60);
  return res
    .status(429)
    .set("Retry-After", String(seconds))
    .json({
      error: `Too many attempts. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`,
    });
}

router.post("/register", async (req, res) => {
  const username = asString(req.body.username).trim();
  const password = asString(req.body.password);

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }
  if (username.length < 3 || username.length > 60) {
    return res.status(400).json({ error: "Username must be between 3 and 60 characters" });
  }
  if (!USERNAME.test(username)) {
    return res
      .status(400)
      .json({ error: "Usernames can use letters, numbers, spaces, dots, dashes and underscores" });
  }
  const problem = passwordProblem(password, username);
  if (problem) {
    return res.status(400).json({ error: problem });
  }

  const wait = registerLimit.take(req.ip);
  if (wait) {
    return tooMany(res, wait);
  }

  try {
    // "Om" and "om" would be easy to mistake for each other.
    const taken = await pool.query("SELECT 1 FROM users WHERE LOWER(username) = LOWER($1)", [
      username,
    ]);
    if (taken.rows.length) {
      return res.status(409).json({ error: "Username already taken" });
    }

    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const insertResult = await pool.query(
      "INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username",
      [username, hash]
    );
    const user = insertResult.rows[0];
    startSession(res, user);
    return res.status(201).json({ user });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "Username already taken" });
    }
    console.error("POST /api/auth/register failed:", error);
    return res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/login", async (req, res) => {
  const username = asString(req.body.username).trim();
  const password = asString(req.body.password);

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  const checks = loginLimits.map(({ keyOf, limiter }) => ({
    limiter,
    key: keyOf(req.ip, username.toLowerCase()),
  }));
  // Counted before the password is checked, so parallel guesses can't slip by.
  for (const { limiter, key } of checks) {
    const wait = limiter.take(key);
    if (wait) {
      return tooMany(res, wait);
    }
  }

  try {
    const result = await pool.query(
      "SELECT id, username, password_hash FROM users WHERE username = $1",
      [username]
    );
    const row = result.rows[0];
    const matches = await bcrypt.compare(password, row?.password_hash || DUMMY_HASH);
    if (!row || !matches) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const [own, ...shared] = checks;
    own.limiter.clear(own.key);
    shared.forEach(({ limiter, key }) => limiter.giveBack(key));

    const user = { id: row.id, username: row.username };
    startSession(res, user);
    return res.json({ user });
  } catch (error) {
    // Our fault, not a wrong password.
    checks.forEach(({ limiter, key }) => limiter.giveBack(key));
    console.error("POST /api/auth/login failed:", error);
    return res.status(500).json({ error: "Login failed" });
  }
});

router.post("/logout", (_req, res) => {
  endSession(res);
  return res.status(204).end();
});

/** Who is signed in. `user` is null for visitors, which isn't an error. */
router.get("/me", async (req, res) => {
  const session = readSession(req);
  if (!session) {
    return res.json({ user: null });
  }

  try {
    const result = await pool.query(
      "SELECT id, username, created_at FROM users WHERE id = $1 AND username = $2",
      [session.id, session.username]
    );
    if (!result.rows.length) {
      endSession(res);
      return res.json({ user: null });
    }
    return res.json({ user: result.rows[0] });
  } catch (error) {
    console.error("GET /api/auth/me failed:", error);
    return res.status(500).json({ error: "Failed to load user" });
  }
});

module.exports = router;
