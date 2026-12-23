# Playtrove

A game directory for finding your next game: browse by genre, preview screenshots, save favourites and share reviews.

Built with React, Node.js, Express, PostgreSQL and Docker.

## Features

- 342 games with artwork, screenshots, tags and critic scores
- Search by title, studio, genre or tag; filter, sort and page through results
- Scrub through screenshots by moving the mouse across a cover
- Game of the day, the same for everyone, with a countdown to the next one
- Arcade with eight built-in games: Ludo, Snakes and Ladders, Snake, 2048, Four in a Row, Tic-tac-toe, Cover Match and Minesweeper
- Guess the game: a daily puzzle with a blurred screenshot, six guesses, clues and streaks
- "Roll for it": a reel that picks a random game
- Accounts with a personal library of saved games
- Write, edit and delete your own reviews (one per game)
- "Play on itch.io" for browser games

## Technical Details

### Tech stack

| Part | Technology |
|---|---|
| Client | React 18, React Router 6, Vite 5, CSS Modules |
| Server | Node.js 20, Express 4 |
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
| `users` | Usernames and password hashes |
| `reviews` | Ratings and text, at most one per user and game |
| `saved_games` | Each user's library |
| `daily_games`, `daily_guesses` | The game picked for each date |

The server creates missing tables and columns when it starts, then adds any new games from `server/data/catalog.json`.

### How the main parts work

- **Daily picks:** the first request of the day picks a game and stores it under that date. The date is the primary key, so simultaneous requests can't create two picks. Days change at midnight in New York, including daylight saving.
- **Guessing game:** the browser sends its guesses and the server compares them with the answer, which it only reveals when the game ends.
- **Arcade:** game rules are plain JavaScript functions, separate from the React screens. Each game is downloaded only when opened. Tic-tac-toe searches every possible move, and Four in a Row looks several moves ahead with alpha-beta search.
- **SEO:** in production, the server adds a title, description, JSON-LD structured data and readable text to each page before React loads.

## Run Everything with Docker

1. Make sure Docker Desktop is installed and running.
2. Create `.env` with random secrets: `node server/scripts/setupSecrets.js`
3. From the root folder, run:

```bash
docker compose up --build
```

4. Open:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api/games

An existing database is upgraded when the server starts. Accounts and reviews are kept.

## Publish It

`docker-compose.prod.yml` builds the published version: one server for the website and the API, with its own database.

```bash
docker compose -f docker-compose.prod.yml up --build
```

It opens at http://localhost:8080. Before going live, set these in `.env`:

- `SITE_URL`: the public address, starting with `https://`. Search engine links and the secure login cookie depend on it.
- `TRUST_PROXY`: the number of proxies in front of the server, usually `1` on a hosting service. Login limits count visitors by address, so this has to be right.

This version sends every page with its own title, description, structured data and readable text, plus `/sitemap.xml` and `/robots.txt`. The text comes from `client/src/content/`. The development version at port 3000 doesn't do this.

## Login Security

- Logins are kept in an HttpOnly cookie that scripts can't read. Changes sent from other sites are refused.
- Five wrong passwords for one account block that visitor from it for 15 minutes. Limits are kept in memory, so they reset when the server restarts.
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
| `GET /api/games/:id` | One game with reviews and similar games |
| `POST /api/auth/register`, `POST /api/auth/login` | Log in and set the login cookie |
| `POST /api/auth/logout` | Clear the login cookie |
| `GET /api/auth/me` | The signed-in user, or `null` |
| `POST /api/reviews` | Add a review |
| `PUT /api/reviews/:id`, `DELETE /api/reviews/:id` | Change or delete your own review |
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
