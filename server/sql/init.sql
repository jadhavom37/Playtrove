CREATE TABLE IF NOT EXISTS games (
  id SERIAL PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  genre VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  cover_image_url TEXT NOT NULL,
  release_year INT NOT NULL,
  game_url TEXT
);

ALTER TABLE games ADD COLUMN IF NOT EXISTS game_url TEXT;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  game_id INT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  user_id INT REFERENCES users(id) ON DELETE SET NULL,
  username VARCHAR(60) NOT NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 10),
  review_text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE reviews ADD COLUMN IF NOT EXISTS user_id INT REFERENCES users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS reviews_user_game_unique ON reviews (user_id, game_id);

INSERT INTO games (title, genre, description, cover_image_url, release_year, game_url)
VALUES
('The Witcher 3: Wild Hunt', 'RPG', 'An open-world fantasy RPG with deep storytelling and rich side quests.', 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1wyy.jpg', 2015, NULL),
('Elden Ring', 'Action RPG', 'A challenging dark fantasy adventure built around exploration and combat mastery.', 'https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg', 2022, NULL),
('Cyberpunk 2077', 'Action RPG', 'A futuristic RPG set in Night City with narrative-driven missions and upgrades.', 'https://images.igdb.com/igdb/image/upload/t_cover_big/co7497.jpg', 2020, NULL),
('Red Dead Redemption 2', 'Action Adventure', 'A cinematic western epic focused on story, survival, and exploration.', 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1q1f.jpg', 2018, NULL),
('God of War Ragnarök', 'Action Adventure', 'A mythological action journey with cinematic combat and emotional storytelling.', 'https://images.igdb.com/igdb/image/upload/t_cover_big/co5w8r.jpg', 2022, NULL),
('Hades', 'Roguelike', 'A fast-paced roguelike dungeon crawler with excellent combat and narrative progression.', 'https://images.igdb.com/igdb/image/upload/t_cover_big/co2g6g.jpg', 2020, NULL),
('Baldur''s Gate 3', 'CRPG', 'A party-based roleplaying game with deep tactical combat and branching stories.', 'https://images.igdb.com/igdb/image/upload/t_cover_big/co670h.jpg', 2023, NULL),
('Hollow Knight', 'Metroidvania', 'A challenging hand-drawn action platformer set in a haunting underground kingdom.', 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1rgi.jpg', 2017, NULL),
('Minecraft', 'Sandbox', 'A creative sandbox game where players build, explore, and survive in block worlds.', 'https://images.igdb.com/igdb/image/upload/t_cover_big/co49x5.jpg', 2011, NULL),
('Stardew Valley', 'Simulation', 'A relaxing farming and life simulation game with crafting, friendships, and exploration.', 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1x7d.jpg', 2016, NULL),
('Dungeon Zombie Rush', 'Action', 'A fast survival challenge where you fight incoming zombie waves in dungeon arenas.', 'https://picsum.photos/seed/dungeon-zombie-rush/600/800', 2026, 'https://omyy37.itch.io/dungeon-zombie-rush'),
('Color Ball', 'Arcade', 'A reflex-based arcade experience centered around color timing and quick movement.', 'https://picsum.photos/seed/color-ball/600/800', 2026, 'https://omyy37.itch.io/color-ball')
ON CONFLICT DO NOTHING;

INSERT INTO reviews (game_id, username, rating, review_text)
VALUES
(1, 'Luna', 10, 'Still one of the best RPGs ever made.'),
(1, 'Aiden', 9, 'Amazing storytelling and side quests.'),
(2, 'Ravi', 10, 'Brutal but extremely rewarding combat and world design.'),
(3, 'Mia', 8, 'Great setting and characters, now much improved.'),
(4, 'Noah', 10, 'An unforgettable story with excellent world immersion.'),
(5, 'Skye', 9, 'Fantastic combat and emotional journey.'),
(6, 'Theo', 9, 'Perfect for quick sessions with long-term progression.'),
(7, 'Ivy', 10, 'Deep roleplaying freedom and brilliant writing.'),
(8, 'Kai', 9, 'Tight controls, gorgeous art, and excellent challenge.'),
(10, 'Rose', 9, 'Very cozy and endlessly charming gameplay.')
ON CONFLICT DO NOTHING;
