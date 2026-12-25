const jwt = require("jsonwebtoken");
const { validateAccessTokenPayload } = require("./accessTokenPayload");

const COOKIE = "playtrove_session";
const COOKIE_PATH = "/api";
const JWT_NAMES = { issuer: "game-discovery-app", audience: "game-discovery-client" };

function cookieOptions() {
  return {
    // Scripts in the page can't read it, and other sites can't make browsers send it.
    httpOnly: true,
    sameSite: "strict",
    secure: (process.env.SITE_URL || "").startsWith("https://"),
    path: COOKIE_PATH,
  };
}

/** `user` needs id, username and session_version; logging out raises the version. */
function startSession(res, user) {
  const token = jwt.sign({ username: user.username, v: user.session_version }, process.env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    algorithm: "HS256",
    ...JWT_NAMES,
  });
  res.cookie(COOKIE, token, {
    ...cookieOptions(),
    expires: new Date(jwt.decode(token).exp * 1000),
  });
}

function endSession(res) {
  res.clearCookie(COOKIE, cookieOptions());
}

/** What the login cookie says: { id, username, version }, or null. Check the version too. */
function readSession(req) {
  const prefix = `${COOKIE}=`;
  const pair = (req.headers.cookie || "").split(/;\s*/).find((part) => part.startsWith(prefix));
  if (!pair) {
    return null;
  }
  try {
    const payload = jwt.verify(pair.slice(prefix.length), process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      ...JWT_NAMES,
    });
    const { ok, userId, username } = validateAccessTokenPayload(payload);
    return ok ? { id: userId, username, version: payload.v } : null;
  } catch {
    return null;
  }
}

module.exports = { startSession, endSession, readSession };
