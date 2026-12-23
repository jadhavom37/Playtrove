require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { waitForDatabase, ensureSchema } = require("./db");
const { checkJwtSecret } = require("./lib/jwtSecret");
const { securityHeaders, sameSiteWrites } = require("./middleware/security");
const gamesRouter = require("./routes/games");
const reviewsRouter = require("./routes/reviews");
const libraryRouter = require("./routes/library");
const authRouter = require("./routes/auth");
const guessRouter = require("./routes/guess");
const { createSiteRouter } = require("./site");

const app = express();
const port = process.env.PORT || 5000;
const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

app.disable("x-powered-by");
// Behind a proxy, set TRUST_PROXY to the number of proxies. Otherwise every
// visitor seems to share one address, and the login limits count them together.
app.set("trust proxy", Number(process.env.TRUST_PROXY || 0));

app.use(securityHeaders);
app.use(cors({ origin: clientUrl, credentials: true }));
app.use(sameSiteWrites([clientUrl]));
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/games", gamesRouter);
app.use("/api/guess", guessRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/library", libraryRouter);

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

async function startServer() {
  try {
    checkJwtSecret();
    await waitForDatabase();
    await ensureSchema();
    app.listen(port, () => {
      console.log(`Server running at http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Could not start server:", error);
    process.exit(1);
  }
}

startServer();
