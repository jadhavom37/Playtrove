/**
 * Shared validation for JWT access tokens issued by this app.
 * Keeps /api/auth/me and authenticate middleware in sync.
 */
function validateAccessTokenPayload(payload) {
  const userId = Number(payload.sub);
  if (!Number.isFinite(userId)) {
    return { ok: false, error: "Invalid token payload" };
  }

  const rawUsername = payload.username;
  if (!rawUsername || typeof rawUsername !== "string") {
    return { ok: false, error: "Invalid token payload" };
  }

  const username = rawUsername.trim();
  if (!username.length) {
    return { ok: false, error: "Invalid token payload" };
  }

  return { ok: true, userId, username };
}

module.exports = {
  validateAccessTokenPayload,
};
