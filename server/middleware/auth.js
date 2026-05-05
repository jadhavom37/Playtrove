const jwt = require("jsonwebtoken");

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return secret;
}

function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  const token = match ? match[1].trim() : null;

  if (!token) {
    return res.status(401).json({ error: "Missing or invalid Authorization header" });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      issuer: "game-discovery-app",
      audience: "game-discovery-client",
    });
    const userId = Number(payload.sub);
    if (!Number.isFinite(userId) || !payload.username) {
      return res.status(401).json({ error: "Invalid token payload" });
    }
    req.user = {
      id: userId,
      username: payload.username,
    };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

module.exports = {
  authenticate,
};
