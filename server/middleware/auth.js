const { pool } = require("../db");
const { readSession } = require("../lib/session");

async function authenticate(req, res, next) {
  try {
    const session = readSession(req);
    const found =
      session &&
      (await pool.query(
        "SELECT id, username, is_admin FROM users WHERE id = $1 AND session_version = $2",
        [session.id, session.version ?? -1]
      ));
    if (!found?.rows.length) {
      return res.status(401).json({ error: "Your session has ended. Log in and try again." });
    }
    req.user = found.rows[0];
    return next();
  } catch (error) {
    return next(error);
  }
}

/** Use after `authenticate`. Hides that the page exists from everyone else. */
function requireAdmin(req, res, next) {
  return req.user.is_admin ? next() : res.status(404).json({ error: "Route not found" });
}

module.exports = { authenticate, requireAdmin };
