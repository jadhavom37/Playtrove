const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../db");
const { createLimiter } = require("../lib/attemptLimiter");
const { passwordProblem } = require("../lib/passwordRules");
const { createRecoveryCode, hashRecoveryCode } = require("../lib/recoveryCode");
const { endSession, readSession, startSession } = require("../lib/session");
const { visitorKey } = require("../lib/visitorKey");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

const SALT_ROUNDS = 10;
const MAX_USERNAME = 60;
const MINUTE = 60 * 1000;
const USERNAME = /^[\p{L}\p{N} _.-]+$/u;

// Each login attempt counts against all three; a success is taken back.
const loginLimits = [
  // The address limit goes first, so a blocked address can't add more entries.
  { keyOf: (ip) => ip, limiter: createLimiter({ max: 30, windowMs: 15 * MINUTE }) },
  { keyOf: (ip, name) => `${ip} ${name}`, limiter: createLimiter({ max: 5, windowMs: 15 * MINUTE }) },
  // Guessing at one account from many addresses.
  { keyOf: (_ip, name) => name, limiter: createLimiter({ max: 50, windowMs: 15 * MINUTE }) },
];
const registerLimit = createLimiter({ max: 10, windowMs: 60 * MINUTE });
const recoverLimit = createLimiter({ max: 10, windowMs: 60 * MINUTE });

// Compared against when a username doesn't exist, so both cases take as long.
const DUMMY_HASH = bcrypt.hashSync("no account has this password", SALT_ROUNDS);

/** Non-string values become "" so they fail the "required" checks. */
function asString(value) {
  return typeof value === "string" ? value : "";
}

function cleanUsername(value) {
  return asString(value).normalize("NFKC").replace(/\s+/g, " ").trim();
}

/** Latin mixed with Cyrillic or Greek letters is how lookalike names are made. */
function mixesAlphabets(name) {
  return /\p{Script=Latin}/u.test(name) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(name);
}

/** What the browser may know about an account. */
function publicUser(row) {
  return { id: row.id, username: row.username, is_admin: row.is_admin };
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
  const username = cleanUsername(req.body.username);
  const password = asString(req.body.password);

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }
  if (username.length < 3 || username.length > MAX_USERNAME) {
    return res.status(400).json({ error: "Username must be between 3 and 60 characters" });
  }
  if (mixesAlphabets(username)) {
    return res.status(400).json({ error: "Usernames can't mix letters from different alphabets" });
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

  const wait = registerLimit.take(visitorKey(req.ip));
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
    const code = createRecoveryCode();
    const insertResult = await pool.query(
      `INSERT INTO users (username, password_hash, recovery_hash) VALUES ($1, $2, $3)
       RETURNING id, username, is_admin, session_version`,
      [username, hash, hashRecoveryCode(code)]
    );
    const row = insertResult.rows[0];
    startSession(res, row);
    // The only time the code is ever sent; the database keeps just its hash.
    return res.status(201).json({ user: publicUser(row), recovery_code: code });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "Username already taken" });
    }
    console.error("POST /api/auth/register failed:", error);
    return res.status(500).json({ error: "Registration failed" });
  }
});

/**
 * Checks a password within the login limits. Returns the account's row, or null
 * after answering the request itself.
 */
async function checkPassword(req, res, username, password, refusal) {
  // Nobody has a name this long, and the limits below remember each name tried.
  if (username.length > MAX_USERNAME) {
    res.status(401).json({ error: refusal });
    return null;
  }

  const checks = loginLimits.map(({ keyOf, limiter }) => ({
    limiter,
    key: keyOf(visitorKey(req.ip), username.toLowerCase()),
  }));
  // Counted before the password is checked, so parallel guesses can't slip by.
  for (const { limiter, key } of checks) {
    const wait = limiter.take(key);
    if (wait) {
      tooMany(res, wait);
      return null;
    }
  }

  try {
    const result = await pool.query(
      `SELECT id, username, is_admin, password_hash, session_version
       FROM users WHERE username = $1`,
      [username]
    );
    const row = result.rows[0];
    const matches = await bcrypt.compare(password, row?.password_hash || DUMMY_HASH);
    if (!row || !matches) {
      res.status(401).json({ error: refusal });
      return null;
    }

    const [address, own, account] = checks;
    own.limiter.clear(own.key);
    [address, account].forEach(({ limiter, key }) => limiter.giveBack(key));
    return row;
  } catch (error) {
    // Our fault, not a wrong password.
    checks.forEach(({ limiter, key }) => limiter.giveBack(key));
    throw error;
  }
}

router.post("/login", async (req, res) => {
  const username = cleanUsername(req.body.username);
  const password = asString(req.body.password);

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  try {
    const row = await checkPassword(req, res, username, password, "Invalid username or password");
    if (!row) {
      return undefined;
    }
    startSession(res, row);
    return res.json({ user: publicUser(row) });
  } catch (error) {
    console.error("POST /api/auth/login failed:", error);
    return res.status(500).json({ error: "Login failed" });
  }
});

/**
 * Body: { username, code, password }. Sets a new password with a recovery code,
 * ends every session, and answers with a new code because each works once.
 */
router.post("/recover", async (req, res, next) => {
  const username = cleanUsername(req.body.username);
  const code = asString(req.body.code);
  const password = asString(req.body.password);

  if (!username || !code || !password) {
    return res.status(400).json({ error: "Username, recovery code and new password are required" });
  }
  const problem = passwordProblem(password, username);
  if (problem) {
    return res.status(400).json({ error: problem });
  }
  const wait = recoverLimit.take(visitorKey(req.ip));
  if (wait) {
    return tooMany(res, wait);
  }

  try {
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const nextCode = createRecoveryCode();
    // One statement, so the same code can't be used twice at the same moment.
    const result = await pool.query(
      `UPDATE users
       SET password_hash = $1, recovery_hash = $2, session_version = session_version + 1
       WHERE username = $3 AND recovery_hash = $4
       RETURNING id, username, is_admin, session_version`,
      [hash, hashRecoveryCode(nextCode), username, hashRecoveryCode(code)]
    );
    const row = result.rows[0];
    if (!row) {
      return res.status(401).json({ error: "That username and recovery code don't match" });
    }
    startSession(res, row);
    return res.json({ user: publicUser(row), recovery_code: nextCode });
  } catch (error) {
    return next(error);
  }
});

/** Body: { password }. Replaces the recovery code, so an old one stops working. */
router.post("/recovery-code", authenticate, async (req, res, next) => {
  try {
    const password = asString(req.body.password);
    const row = await checkPassword(req, res, req.user.username, password, "Wrong password");
    if (!row) {
      return undefined;
    }
    const code = createRecoveryCode();
    await pool.query("UPDATE users SET recovery_hash = $1 WHERE id = $2", [
      hashRecoveryCode(code),
      row.id,
    ]);
    return res.json({ recovery_code: code });
  } catch (error) {
    return next(error);
  }
});

/** Body: { password }. Deletes the account with its reviews, saved games and reports. */
router.delete("/account", authenticate, async (req, res, next) => {
  try {
    const password = asString(req.body.password);
    const row = await checkPassword(req, res, req.user.username, password, "Wrong password");
    if (!row) {
      return undefined;
    }
    // Deleting only the user would leave the reviews behind without an owner. One
    // statement, so either everything is deleted or nothing is.
    await pool.query(
      `WITH own_reviews AS (DELETE FROM reviews WHERE user_id = $1)
       DELETE FROM users WHERE id = $1`,
      [row.id]
    );
    endSession(res);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

/** Ends every session of this user, on all devices. */
router.post("/logout", async (req, res, next) => {
  const session = readSession(req);
  endSession(res);
  try {
    if (session) {
      await pool.query(
        "UPDATE users SET session_version = session_version + 1 WHERE id = $1 AND session_version = $2",
        [session.id, session.version ?? -1]
      );
    }
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

/** Who is signed in. `user` is null for visitors, which isn't an error. */
router.get("/me", async (req, res) => {
  const session = readSession(req);
  if (!session) {
    return res.json({ user: null });
  }

  try {
    const result = await pool.query(
      "SELECT id, username, is_admin FROM users WHERE id = $1 AND session_version = $2",
      [session.id, session.version ?? -1]
    );
    if (!result.rows.length) {
      endSession(res);
      return res.json({ user: null });
    }
    return res.json({ user: publicUser(result.rows[0]) });
  } catch (error) {
    console.error("GET /api/auth/me failed:", error);
    return res.status(500).json({ error: "Failed to load user" });
  }
});

module.exports = router;
