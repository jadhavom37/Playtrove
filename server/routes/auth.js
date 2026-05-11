const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");
const { validateAccessTokenPayload } = require("../lib/accessTokenPayload");

const router = express.Router();

const SALT_ROUNDS = 10;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return secret;
}

/** JWT payload carries username via custom claim. */
function signTokenWithUsername(user) {
  return jwt.sign(
    { username: user.username },
    getJwtSecret(),
    {
      subject: String(user.id),
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
      algorithm: "HS256",
      issuer: "game-discovery-app",
      audience: "game-discovery-client",
    }
  );
}

router.post("/register", async (req, res) => {
  const usernameRaw = (req.body.username || "").trim();
  const password = req.body.password;

  if (!usernameRaw || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  if (usernameRaw.length < 3 || usernameRaw.length > 60) {
    return res.status(400).json({ error: "Username must be between 3 and 60 characters" });
  }

  if (typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  try {
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const insertResult = await pool.query(
      `INSERT INTO users (username, password_hash)
       VALUES ($1, $2)
       RETURNING id, username, created_at`,
      [usernameRaw, hash]
    );

    const user = insertResult.rows[0];
    const token = signTokenWithUsername(user);

    return res.status(201).json({
      token,
      user: { id: user.id, username: user.username },
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "Username already taken" });
    }
    console.error("POST /api/auth/register failed:", error);
    return res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/login", async (req, res) => {
  const username = (req.body.username || "").trim();
  const password = req.body.password;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  try {
    const result = await pool.query(
      `SELECT id, username, password_hash FROM users WHERE username = $1`,
      [username]
    );

    if (!result.rows.length) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const user = result.rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);

    if (!ok) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const token = signTokenWithUsername({
      id: user.id,
      username: user.username,
    });

    return res.json({
      token,
      user: { id: user.id, username: user.username },
    });
  } catch (error) {
    console.error("POST /api/auth/login failed:", error);
    return res.status(500).json({ error: "Login failed" });
  }
});

router.get("/me", async (req, res) => {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  const token = match ? match[1].trim() : null;

  if (!token) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      issuer: "game-discovery-app",
      audience: "game-discovery-client",
    });

    const validated = validateAccessTokenPayload(payload);
    if (!validated.ok) {
      return res.status(401).json({ error: validated.error });
    }

    const dbResult = await pool.query(
      `SELECT id, username, created_at FROM users WHERE id = $1`,
      [validated.userId]
    );

    if (!dbResult.rows.length) {
      return res.status(401).json({ error: "User no longer exists" });
    }

    const row = dbResult.rows[0];
    if (row.username !== validated.username) {
      return res.status(401).json({ error: "Invalid token payload" });
    }
    return res.json({
      user: {
        id: row.id,
        username: row.username,
        created_at: row.created_at,
      },
    });
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
});

module.exports = router;
