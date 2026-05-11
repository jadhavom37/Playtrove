const { Pool } = require("pg");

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

    await pool.query("ALTER TABLE games ADD COLUMN IF NOT EXISTS game_url TEXT");
    await pool.query(
      `INSERT INTO games (title, genre, description, cover_image_url, release_year, game_url)
       SELECT $1::varchar, $2::varchar, $3::text, $4::text, $5::int, $6::text
       WHERE NOT EXISTS (SELECT 1 FROM games WHERE title = $1::varchar)`,
      [
        "Dungeon Zombie Rush",
        "Action",
        "A fast survival challenge where you fight incoming zombie waves in dungeon arenas.",
        "https://picsum.photos/seed/dungeon-zombie-rush/600/800",
        2026,
        "https://omyy37.itch.io/dungeon-zombie-rush",
      ]
    );
    await pool.query(
      `INSERT INTO games (title, genre, description, cover_image_url, release_year, game_url)
       SELECT $1::varchar, $2::varchar, $3::text, $4::text, $5::int, $6::text
       WHERE NOT EXISTS (SELECT 1 FROM games WHERE title = $1::varchar)`,
      [
        "Color Ball",
        "Arcade",
        "A reflex-based arcade experience centered around color timing and quick movement.",
        "https://picsum.photos/seed/color-ball/600/800",
        2026,
        "https://omyy37.itch.io/color-ball",
      ]
    );
  },
};
