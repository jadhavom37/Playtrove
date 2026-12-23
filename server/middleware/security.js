const CONTENT_POLICY = [
  "default-src 'self'",
  "img-src 'self' https: data:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

function securityHeaders(_req, res, next) {
  res.set({
    "Content-Security-Policy": CONTENT_POLICY,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
  });
  if ((process.env.SITE_URL || "").startsWith("https://")) {
    res.set("Strict-Transport-Security", "max-age=31536000");
  }
  next();
}

/** Browsers name the page a change came from; refuse any that isn't this site. */
function sameSiteWrites(allowedOrigins) {
  return (req, res, next) => {
    const { origin, host } = req.headers;
    const reading = ["GET", "HEAD", "OPTIONS"].includes(req.method);
    const ownPage = [`http://${host}`, `https://${host}`, ...allowedOrigins].includes(origin);
    if (reading || !origin || ownPage) {
      return next();
    }
    return res.status(403).json({ error: "This request came from another site" });
  };
}

module.exports = { securityHeaders, sameSiteWrites };
