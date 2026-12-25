require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { pool, waitForDatabase, ensureSchema } = require("./db");
const { alertOnErrors, sendAlert } = require("./lib/alerts");
const { checkJwtSecret } = require("./lib/jwtSecret");
const { requestLimit } = require("./middleware/requestLimit");
const { securityHeaders, sameSiteWrites } = require("./middleware/security");
const gamesRouter = require("./routes/games");
const reviewsRouter = require("./routes/reviews");
const libraryRouter = require("./routes/library");
const authRouter = require("./routes/auth");
const guessRouter = require("./routes/guess");
const moderationRouter = require("./routes/moderation");
const { createSiteRouter } = require("./site");

const app = express();
const port = process.env.PORT || 5000;
const SHUTDOWN_MS = 8000;
const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

app.disable("x-powered-by");
// Behind a proxy, set TRUST_PROXY to the number of proxies. Otherwise every
// visitor seems to share one address, and the login limits count them together.
app.set("trust proxy", Number(process.env.TRUST_PROXY || 0));

app.use(alertOnErrors);
app.use(securityHeaders);
app.use(cors({ origin: clientUrl, credentials: true }));
app.use(requestLimit);
app.use(sameSiteWrites([clientUrl]));
// Nothing here sends compressed bodies, and unpacking them is an extra way to attack.
app.use(express.json({ limit: "32kb", inflate: false }));
// PostgreSQL refuses text with a null character.
app.use((req, res, next) => {
  const values = [...Object.values(req.query), ...Object.values(req.body || {})];
  const invalid = values.some((value) => typeof value === "string" && value.includes("\0"));
  return invalid ? res.status(400).json({ error: "Invalid request" }) : next();
});

// Shared for a second, so a flood of checks can't keep the database busy.
let lastCheck = { at: 0 };
function checkDatabase() {
  if (Date.now() - lastCheck.at > 1000) {
    lastCheck = { at: Date.now(), result: pool.query("SELECT 1") };
  }
  return lastCheck.result;
}

/** For uptime monitors: fails when the database can't be reached. */
app.get("/api/health", async (_req, res) => {
  try {
    await checkDatabase();
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/games", gamesRouter);
app.use("/api/guess", guessRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/library", libraryRouter);
app.use("/api/moderation", moderationRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// In development Vite serves the website instead.
if (process.env.STATIC_DIR) {
  app.use(createSiteRouter(process.env.STATIC_DIR));
}

app.use((error, _req, res, _next) => {
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) {
    console.error("Request failed:", error);
  }
  res.status(status).json({ error: status === 500 ? "Something went wrong" : "Invalid request" });
});

// The state is unknown after a crash, so report it and let Docker restart the server.
process.on("uncaughtException", async (error) => {
  console.error("Crashed:", error);
  await sendAlert("the server crashed and is restarting. See the server log.");
  process.exit(1);
});

async function startServer() {
  try {
    checkJwtSecret();
    await waitForDatabase();
    await ensureSchema();
    const server = app.listen(port, () => {
      console.log(`Server running at http://localhost:${port}`);
    });
    // Sent when an update is published: finish what's running, then stop.
    process.once("SIGTERM", () => {
      server.close(() => process.exit(0));
      server.closeIdleConnections();
      setTimeout(() => process.exit(0), SHUTDOWN_MS).unref();
    });
  } catch (error) {
    console.error("Could not start server:", error);
    process.exit(1);
  }
}

startServer();
