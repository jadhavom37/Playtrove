# Game Discovery & Review Platform

Full-stack beginner-friendly web app using:
- React + Vite (`client`)
- Node.js + Express (`server`)
- PostgreSQL (Docker)
- Docker Compose for all services

## Project Structure

```
game-discovery-app/
├── client/
├── server/
├── docker-compose.yml
├── .env
└── README.md
```

## Features

- Homepage with game grid
- Search by game title or genre
- Top Rated section
- Individual game details page
- Submit reviews (username, rating out of 10, text)
- Optional "Play on itch.io" links for external games
- PostgreSQL schema + seeded sample games/reviews

## Run Everything with Docker

1. Make sure Docker Desktop is installed and running.
2. From the root folder, run:

```bash
docker compose up --build
```

3. Open:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api/games

## API Endpoints

- `GET /api/games` - all games with average rating
- `GET /api/games/search?q=query` - search by title/genre
- `GET /api/games/:id` - one game + reviews
- `POST /api/reviews` - submit review

### POST /api/reviews body

```json
{
  "game_id": 1,
  "username": "Player1",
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
