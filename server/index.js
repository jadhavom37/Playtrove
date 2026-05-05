require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { waitForDatabase, ensureSchema } = require("./db");
const gamesRouter = require("./routes/games");
const reviewsRouter = require("./routes/reviews");
const authRouter = require("./routes/auth");

const app = express();
const port = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || "*",
  })
);
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/games", gamesRouter);
app.use("/api/reviews", reviewsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

async function startServer() {
  try {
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
