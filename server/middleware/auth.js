const { readSession } = require("../lib/session");

function authenticate(req, res, next) {
  req.user = readSession(req);
  if (!req.user) {
    return res.status(401).json({ error: "Your session has ended. Log in and try again." });
  }
  return next();
}

module.exports = { authenticate };
