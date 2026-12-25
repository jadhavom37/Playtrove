const QUIET_MS = 10 * 60 * 1000;
const TIMEOUT_MS = 5000;

let quietUntil = 0;
let skipped = 0;

/**
 * Sends a short message to ALERT_WEBHOOK_URL (a Discord or Slack webhook), at
 * most once every ten minutes. Never pass user data or secrets in `message`.
 */
async function sendAlert(message) {
  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url) {
    return;
  }
  if (Date.now() < quietUntil) {
    skipped += 1;
    return;
  }
  quietUntil = Date.now() + QUIET_MS;
  const text = `Playtrove: ${message}${skipped ? ` (and ${skipped} more since the last alert)` : ""}`;
  skipped = 0;
  // Discord reads "content", Slack reads "text".
  const body = new URL(url).hostname.endsWith("slack.com") ? { text } : { content: text };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error("The alert was refused with status", response.status);
    }
  } catch (error) {
    // The error can contain the webhook address, which is a secret.
    console.error("The alert couldn't be sent:", error.name);
  }
}

/** Reports every request that ends in a server error. */
function alertOnErrors(req, res, next) {
  // Routers change req.path while they work, so read it now.
  const { method, path } = req;
  res.on("finish", () => {
    if (res.statusCode === 500) {
      sendAlert(`${method} ${path.slice(0, 80)} failed. See the server log.`);
    }
  });
  next();
}

module.exports = { sendAlert, alertOnErrors };
