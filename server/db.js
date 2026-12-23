const { Pool } = require("pg");
const { seedCatalog } = require("./lib/seedCatalog");

const connectionString = process.env.DATABASE_URL;
const defaultDbConfig = {
  host: process.env.POSTGRES_HOST || "localhost",
  port: Number(process.env.POSTGRES_PORT || 5432),
  database: process.env.POSTGRES_DB || "game_discovery",
  user: process.env.POSTGRES_USER || "postgres",
  password: process.env.POSTGRES_PASSWORD || "postgres",
};

const pool = new Pool({
  ...(connectionString ? { connectionString } : defaultDbConfig),
});

// Without a listener, losing an idle connection would crash the whole server.
pool.on("error", (error) => {
  console.error("Lost an idle database connection:", error.message);
});

async function waitForDatabase(maxRetries = 20, delayMs = 3000) {
  for (let i = 1; i <= maxRetries; i += 1) {
    try {
      await pool.query("SELECT 1");
      console.log("Connected to PostgreSQL");
      return;
    } catch (error) {
      console.log(`Database not ready (attempt ${i}/${maxRetries})...`);
      if (i === maxRetries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

module.exports = {
  pool,
  waitForDatabase,
  async ensureSchema() {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(60) NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await pool.query(`
      ALTER TABLE reviews ADD COLUMN IF NOT EXISTS user_id INT REFERENCES users(id) ON DELETE SET NULL
    `);

    try {
      await pool.query(
        "CREATE UNIQUE INDEX IF NOT EXISTS reviews_user_game_unique ON reviews (user_id, game_id)"
      );
    } catch (error) {
      if (error.code !== "23505") {
        throw error;
      }
      // Older databases may already hold duplicates. Keep them and still start;
      // the reviews route also checks before inserting.
      console.warn(
        "Duplicate reviews exist, so the one-review-per-game index was not created."
      );
    }

    await pool.query(`
      ALTER TABLE games
        ADD COLUMN IF NOT EXISTS game_url TEXT,
        ADD COLUMN IF NOT EXISTS steam_app_id INT,
        ADD COLUMN IF NOT EXISTS developer TEXT,
        ADD COLUMN IF NOT EXISTS critic_score INT,
        ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}',
        ADD COLUMN IF NOT EXISTS screenshots TEXT[] NOT NULL DEFAULT '{}'
    `);
    await pool.query(
      "CREATE UNIQUE INDEX IF NOT EXISTS games_steam_app_unique ON games (steam_app_id)"
    );
    await pool.query("CREATE INDEX IF NOT EXISTS reviews_game_id ON reviews (game_id)");
    await pool.query(`
      CREATE TABLE IF NOT EXISTS saved_games (
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        game_id INT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, game_id)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS daily_games (
        day DATE PRIMARY KEY,
        game_id INT NOT NULL REFERENCES games(id) ON DELETE CASCADE
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS daily_guesses (
        day DATE PRIMARY KEY,
        game_id INT NOT NULL REFERENCES games(id) ON DELETE CASCADE
      )
    `);

    await seedCatalog(pool);
  },
};
