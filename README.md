# Playtrove

A game directory for finding your next game: browse by genre, preview screenshots, save favourites and share reviews.

It's also where I show my own games from itch.io, along with games from my partner studio, Blood Nexus Studio. Playtrove is how I bring my passion for gaming together with my computer science background.

Built with React, Node.js, Express, PostgreSQL and Docker.

## Features

- 342 games with artwork, screenshots, tags and critic scores
- Search by title, studio, genre or tag; filter, sort and page through results
- Scrub through screenshots by moving the mouse across a cover
- Game of the day, the same for everyone, with a countdown to the next one
- Arcade with eight built-in games: Ludo, Snakes and Ladders, Snake, 2048, Four in a Row, Tic-tac-toe, Cover Match and Minesweeper
- Guess the game: a daily puzzle with a blurred screenshot, six guesses, clues and streaks
- 3D tunnel of game boxes on the homepage: pick a mood and three games fly out, or drag to spin the wall
- Scroll to fly through the tunnel, until its boxes line up as the Playtrove logo
- Play Four in a Row right on the homepage
- Accounts with a personal library of saved games
- Write, edit and delete your own reviews (one per game), and report other people's
- Password recovery without an email address, and account deletion
- "Play on itch.io" for browser games

## Technical Details

### Tech stack

| Part | Technology |
|---|---|
| Client | React 18, React Router 7, Vite 6, CSS Modules, Three.js |
| Server | Node.js 24, Express 4 |
| Database | PostgreSQL 16, using `pg` with hand-written SQL |
| Login | JSON Web Tokens in an HttpOnly cookie, bcrypt password hashing |
| Running it | Docker Compose, with separate development and production setups |

### Architecture

```mermaid
flowchart LR
  B[Browser: React app] -->|JSON over /api| E[Express server]
  E -->|SQL| P[(PostgreSQL)]
  E -->|today's puzzle picture| S[Steam image servers]
  B -->|covers and screenshots| S
```

In development, Vite serves the client on port 3000 and the API runs on port 5000. In production, one Express server sends both the built client and the API.

### Database

| Table | What it holds |
|---|---|
| `games` | The catalogue, with tags and screenshots as arrays |
| `users` | Usernames, and hashes of passwords and recovery codes |
| `reviews` | Ratings and text, at most one per user and game |
| `saved_games` | Each user's library |
| `review_reports` | Reviews that players reported |
| `daily_games`, `daily_guesses` | The game picked for each date |

The server creates missing tables and columns when it starts, then adds any new games from `server/data/catalog.json`.

### How the main parts work

- **Daily picks:** the first request of the day picks a game and stores it under that date. The date is the primary key, so simultaneous requests can't create two picks. Days change at midnight in New York, including daylight saving.
- **Guessing game:** the browser sends its guesses and the server compares them with the answer, which it only reveals when the game ends.
- **Arcade:** game rules are plain JavaScript functions, separate from the React screens. Each game is downloaded only when opened. Tic-tac-toe searches every possible move, and Four in a Row looks several moves ahead with alpha-beta search.
- **3D tunnel:** built with Three.js. The spot you grab stays under the pointer: for each movement, the page works out the exact angle that puts it there. Picked games are 3D boxes that follow their link on the page. Drawing stops while the tunnel is off the screen. Without WebGL, picks show as plain covers.
- **Homepage look:** the homepage has its own colours, font and menu, in `client/src/styles/trove.css`. Its moods and texts are in `client/src/content/home.js`.
- **SEO:** in production, the server adds a title, description, JSON-LD structured data and readable text to each page before React loads.

## Run Everything with Docker

1. Make sure Docker Desktop is installed and running, and Node.js is installed.
2. Create `.env` with random secrets: `node server/scripts/setupSecrets.js`
3. From the root folder, run:

```bash
docker compose up --build
```

4. Open:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api/games

An existing database is upgraded when the server starts. Accounts and reviews are kept.

If your database is from before the app had its own limited database account, run these once first:

```bash
node server/scripts/setupSecrets.js
docker compose up -d postgres
docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /docker-entrypoint-initdb.d/zz-app-role.sql'
```

## Publish It

`docker-compose.prod.yml` builds the published version: one server for the website and the API, with its own database.

```bash
docker compose -f docker-compose.prod.yml up --build
```

It opens at http://localhost:8080, on that computer only. To put it online, run an HTTPS proxy such as Caddy or nginx on the same machine and point it at that address.

On a hosting service with its own database, use the root `Dockerfile` and set `DATABASE_URL`, `JWT_SECRET`, `SITE_URL`, `CLIENT_URL` (the same address) and `TRUST_PROXY`. The server creates its tables when it first starts.

Before going live, set these in `.env`:

- `SITE_URL`: the public address, starting with `https://`. Search engine links and the secure login cookie depend on it.
- `TRUST_PROXY`: the number of proxies in front of the server, usually `1` on a hosting service. Login limits count visitors by address, so this has to be right.

This version sends every page with its own title, description, structured data and readable text, plus `/sitemap.xml` and `/robots.txt`. The text comes from `client/src/content/`. The development version at port 3000 doesn't do this.

### Backups

`docker-compose.prod.yml` also saves the database to `backups/` every day and keeps two weeks. Copy that folder to another computer or cloud storage too, because it's lost if the server's disk is.

To put a backup back, which replaces the current data:

```bash
docker compose -f docker-compose.prod.yml stop app
docker compose -f docker-compose.prod.yml run --rm --entrypoint sh backup -c 'pg_restore --clean --if-exists --no-owner --single-transaction --dbname="$PGDATABASE" /backups/playtrove-2026-01-31.dump'
docker compose -f docker-compose.prod.yml start app
```

### Monitoring

- Point an uptime monitor at `/api/health`. It answers 503 when the database can't be reached.
- Set `ALERT_WEBHOOK_URL` in `.env` to a Discord or Slack webhook to get a message when a request fails or the server crashes, at most one every ten minutes.

## Moderation

People can report reviews. To let an account check them at `/moderation`:

```bash
docker compose exec server npm run admin -- "Username"
```

For the published version, use `docker compose -f docker-compose.prod.yml exec app` instead of `docker compose exec server`. Add `--remove` at the end to take it away again.

## Tests

GitHub runs these on every push, together with a security check of the packages.

```bash
# Arcade rules and other browser code
docker compose exec client npm test

# The API. This empties the test database, never the real one
docker compose exec postgres sh -c 'createdb -U "$POSTGRES_USER" playtrove_test'
docker compose exec -e TEST_DATABASE_URL=postgresql://USER:PASSWORD@postgres:5432/playtrove_test server npm test
```

## Login Security

- Logins are kept in an HttpOnly cookie that scripts can't read. Changes sent from other sites are refused.
- Five wrong passwords for one account block that visitor from it for 15 minutes. Limits are kept in memory, so they reset when the server restarts.
- Logging out ends that account's sessions on every device.
- The app uses a limited database account, `playtrove_app`, not the superuser.
- Each account gets a recovery code at sign-up, for setting a new password. It works once and only its hash is stored.
- One visitor can make 300 requests a minute. For the published version, change it with `REQUESTS_PER_MINUTE`.
- Limits count a whole IPv6 network as one visitor, because one connection has billions of addresses.
- The server won't start with a missing, short or example `JWT_SECRET`.

## Add More Games

The starting catalogue is `server/data/catalog.json`. Games you add there appear after a server restart.

To add games from Steam's public store data while the app is running:

```bash
# 200 popular games that aren't listed yet
docker compose exec server npm run import:steam -- --count 200

# Specific games, by Steam app id
docker compose exec server npm run import:steam -- 620 413150
```

Steam limits how fast this runs, so large imports take a while. Imported games use Steam's own descriptions; check Steam's terms before using them on a public site.

## Edit the Profile and Studio Sections

The text and links at the bottom of the homepage are in `client/src/content/profile.js`. The About page questions are in `faq.js` next to it. The studio section lists every catalogue game whose `developer` is `Blood Nexus Studio`.

## API Endpoints

| Endpoint | What it does |
|---|---|
| `GET /api/games` | Games, paged. Options: `q`, `genre`, `tag`, `developer`, `playable=1`, `sort` (`critics`, `players`, `newest`, `oldest`, `title`), `page`, `limit` |
| `GET /api/games/genres` | Genres with game counts |
| `GET /api/games/random` | Random games. Same filters, plus `limit` |
| `GET /api/games/today` | Game of the day, and when the next one arrives (midnight in New York) |
| `GET /api/guess`, `POST /api/guess` | Today's puzzle, and results for `{ "day", "guesses": [gameId] }` |
| `GET /api/guess/picture` | The puzzle's screenshot |
| `GET /api/games/:id` | One game with its newest 100 reviews and similar games |
| `POST /api/auth/register`, `POST /api/auth/login` | Log in and set the login cookie |
| `POST /api/auth/logout` | End this account's sessions on every device |
| `POST /api/auth/recover` | Set a new password with `{ "username", "code", "password" }` |
| `POST /api/auth/recovery-code` | Make a new recovery code. Needs the password |
| `DELETE /api/auth/account` | Delete your account. Needs the password |
| `GET /api/games/:id/cover` | The cover, for picture hosts that block use in 3D, such as itch.io |
| `GET /api/auth/me` | The signed-in user, or `null` |
| `POST /api/reviews` | Add a review, up to 20 an hour |
| `PUT /api/reviews/:id`, `DELETE /api/reviews/:id` | Change or delete your own review |
| `POST /api/reviews/:id/report` | Report a review: `spam`, `abuse`, `spoiler` or `other` |
| `GET /api/moderation`, `DELETE /api/moderation/:reviewId/review`, `DELETE /api/moderation/:reviewId/reports` | Moderators: list reported reviews, delete one, or keep it |
| `GET /api/health` | Whether the server can reach its database |
| `GET /api/library` | Your saved games and reviews |
| `PUT /api/library/:gameId`, `DELETE /api/library/:gameId` | Save or remove a game |

Reviews and library need the login cookie.

### POST /api/reviews body

```json
{
  "game_id": 1,
  "rating": 9,
  "review_text": "Awesome game!"
}
```

## Stop Services

```bash
docker compose down
```

To remove the database volume too:

```bash
docker compose down -v
```
