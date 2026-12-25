const { createLimiter } = require("../lib/attemptLimiter");
const { visitorKey } = require("../lib/visitorKey");

const PER_MINUTE = Number(process.env.REQUESTS_PER_MINUTE) || 300;
const limiter = createLimiter({ max: PER_MINUTE, windowMs: 60 * 1000 });

/** Far more than a person needs (a page takes up to ten), but stops floods. */
function requestLimit(req, res, next) {
  if (req.path.startsWith("/assets/") || req.path === "/api/health") {
    return next();
  }
  const wait = limiter.take(visitorKey(req.ip));
  if (!wait) {
    return next();
  }
  return res
    .status(429)
    .set("Retry-After", String(wait))
    .json({ error: "Too many requests. Wait a minute and try again." });
}

module.exports = { requestLimit };
