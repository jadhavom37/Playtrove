/**
 * Adds more games from Steam's public store data.
 *
 *   npm run import:steam -- --count 200     popular games not in the catalogue yet
 *   npm run import:steam -- 620 413150      specific Steam app ids
 *
 * Steam limits how fast this can go, so expect roughly 40 games a minute.
 */
require("dotenv").config();
const { pool, waitForDatabase, ensureSchema } = require("../db");

const DELAY_MS = 1500;
const RATE_LIMIT_WAIT_MS = 60000;
const MAX_ATTEMPTS = 4;
// Steam content descriptor ids for sexual content.
const ADULT_DESCRIPTORS = [3, 4];

// First match wins, so the more specific genres come first.
const GENRE_MAP = [
  ["Racing", "Racing"],
  ["Sports", "Sports"],
  ["RPG", "RPG"],
  ["Strategy", "Strategy"],
  ["Simulation", "Simulation"],
  ["Adventure", "Adventure"],
  ["Action", "Action"],
  ["Casual", "Arcade"],
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(url) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const response = await fetch(url);
    if (response.ok) {
      return response.json();
    }
    if (response.status !== 429 && response.status !== 403) {
      throw new Error(`${response.status} from ${new URL(url).hostname}`);
    }
    console.log("Steam asked us to slow down, waiting a minute...");
    await wait(RATE_LIMIT_WAIT_MS);
  }
  throw new Error("Still rate limited, try again later");
}

function decodeEntities(text) {
  const named = { amp: "&", quot: '"', lt: "<", gt: ">", apos: "'", "#39": "'" };
  return text.replace(/&(amp|quot|lt|gt|apos|#39);/g, (_match, name) => named[name]);
}

function toGame(appId, data, cover) {
  const steamGenres = (data.genres || []).map((genre) => genre.description);
  const match = GENRE_MAP.find(([steamGenre]) => steamGenres.includes(steamGenre));
  const year = /\d{4}/.exec(data.release_date?.date || "");
  if (data.type !== "game" || !match || !year || !data.short_description) {
    return null;
  }
  if ((data.content_descriptors?.ids || []).some((id) => ADULT_DESCRIPTORS.includes(id))) {
    return null;
  }
  return {
    title: data.name.slice(0, 120),
    genre: match[1],
    description: decodeEntities(data.short_description),
    cover,
    year: Number(year[0]),
    appId,
    developer: data.developers?.[0] || null,
    score: data.metacritic?.score || null,
    tags: steamGenres.filter((genre) => genre !== match[1]).slice(0, 4),
    screenshots: (data.screenshots || []).slice(0, 5).map((shot) => shot.path_full),
  };
}

async function importApp(appId) {
  const body = await getJson(
    `https://store.steampowered.com/api/appdetails?l=english&cc=us&appids=${appId}`
  );
  const data = body?.[appId]?.data;
  if (!data) {
    return null;
  }

  // Newer games have no portrait art at this address; use their wide header instead.
  const portrait = `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_600x900.jpg`;
  const hasPortrait = (await fetch(portrait, { method: "HEAD" })).ok;
  const game = toGame(appId, data, hasPortrait ? portrait : data.header_image);
  if (!game) {
    return null;
  }

  const result = await pool.query(
    `INSERT INTO games (title, genre, description, cover_image_url, release_year,
                        steam_app_id, developer, critic_score, tags, screenshots)
     SELECT $1::varchar, $2, $3, $4, $5, $6, $7, $8, $9, $10
     WHERE NOT EXISTS (SELECT 1 FROM games WHERE LOWER(title) = LOWER($1::varchar))
     ON CONFLICT DO NOTHING`,
    [
      game.title, game.genre, game.description, game.cover, game.year,
      game.appId, game.developer, game.score, game.tags, game.screenshots,
    ]
  );
  return result.rowCount ? game.title : null;
}

async function popularAppIds() {
  const known = await pool.query("SELECT steam_app_id FROM games WHERE steam_app_id IS NOT NULL");
  const seen = new Set(known.rows.map((row) => row.steam_app_id));
  // SteamSpy returns 1000 games a page, most owned first.
  const page = await getJson("https://steamspy.com/api.php?request=all&page=0");
  return Object.values(page)
    .map((app) => app.appid)
    .filter((id) => !seen.has(id));
}

async function main() {
  const args = process.argv.slice(2);
  const countIndex = args.indexOf("--count");
  const count = countIndex >= 0 ? Number(args[countIndex + 1]) : null;
  const ids = countIndex >= 0 ? [] : args.map(Number);
  const validCount = count === null || (Number.isInteger(count) && count > 0);
  const validIds = ids.every((id) => Number.isInteger(id) && id > 0);
  if (!validCount || !validIds || (count === null && !ids.length)) {
    console.log("Usage: npm run import:steam -- --count 200\n   or: npm run import:steam -- 620 413150");
    process.exitCode = 1;
    return;
  }

  await waitForDatabase();
  await ensureSchema();

  const queue = count === null ? ids : await popularAppIds();
  const target = count ?? ids.length;
  let added = 0;
  for (const appId of queue) {
    if (added >= target) {
      break;
    }
    try {
      const title = await importApp(appId);
      if (title) {
        added += 1;
        console.log(`[${added}/${target}] ${title}`);
      } else {
        console.log(`Skipped ${appId} (already listed, not a game, or missing details)`);
      }
    } catch (error) {
      console.log(`Skipped ${appId}: ${error.message}`);
    }
    await wait(DELAY_MS);
  }
  console.log(`Done. Added ${added} games.`);
}

main()
  .catch((error) => {
    console.error("Import failed:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
