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
  connectionTimeoutMillis: 5000,
  // A stuck query fails instead of keeping visitors waiting forever.
  query_timeout: 10000,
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
  /** Creates or upgrades every table, so an empty database works too. */
  async ensureSchema() {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS games (
        id SERIAL PRIMARY KEY,
        title VARCHAR(120) NOT NULL,
        genre VARCHAR(80) NOT NULL,
        description TEXT NOT NULL,
        cover_image_url TEXT NOT NULL,
        release_year INT NOT NULL
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(60) NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await pool.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS session_version INT NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS recovery_hash TEXT,
        ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        game_id INT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
        username VARCHAR(60) NOT NULL,
        rating INT NOT NULL CHECK (rating >= 1 AND rating <= 10),
        review_text TEXT NOT NULL,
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

    await pool.query(`
      CREATE TABLE IF NOT EXISTS review_reports (
        review_id INT NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        reason VARCHAR(20) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (review_id, user_id)
      )
    `);

    await seedCatalog(pool);
  },
};
