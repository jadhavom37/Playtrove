const catalog = require("../data/catalog.json");

/**
 * Adds catalogue games that are missing, matched by title. Rows from the first
 * version of the app (no tags yet) are upgraded in place, so their ids and
 * reviews survive. Anything edited after that is left alone.
 */
async function seedCatalog(pool) {
  const json = JSON.stringify(catalog);
  const source = `
    jsonb_to_recordset($1::jsonb) AS c(
      title text, genre text, description text, cover_image_url text, release_year int,
      game_url text, steam_app_id int, developer text, critic_score int,
      tags text[], screenshots text[]
    )`;

  await pool.query(
    `UPDATE games g SET
       genre = c.genre, description = c.description, cover_image_url = c.cover_image_url,
       release_year = c.release_year, game_url = COALESCE(g.game_url, c.game_url),
       steam_app_id = c.steam_app_id, developer = c.developer,
       critic_score = c.critic_score, tags = c.tags, screenshots = c.screenshots
     FROM ${source}
     WHERE g.title = c.title AND g.tags = '{}'`,
    [json]
  );

  const inserted = await pool.query(
    `INSERT INTO games (title, genre, description, cover_image_url, release_year, game_url,
                        steam_app_id, developer, critic_score, tags, screenshots)
     SELECT c.title, c.genre, c.description, c.cover_image_url, c.release_year, c.game_url,
            c.steam_app_id, c.developer, c.critic_score, c.tags, c.screenshots
     FROM ${source}
     WHERE NOT EXISTS (SELECT 1 FROM games g WHERE g.title = c.title)
     ON CONFLICT DO NOTHING`,
    [json]
  );

  if (inserted.rowCount) {
    console.log(`Added ${inserted.rowCount} games to the catalogue`);
  }
}

module.exports = { seedCatalog };
