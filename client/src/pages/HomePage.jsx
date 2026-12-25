import { Link } from "react-router-dom";
import { ARCADE_GAMES } from "../arcade/registry";
import { fetchGames, fetchGenres, fetchRandomGames } from "../api";
import AboutDeveloper from "../components/AboutDeveloper";
import ArcadeTiles from "../components/ArcadeTiles";
import Cover from "../components/Cover";
import GameOfTheDay from "../components/GameOfTheDay";
import GuessTeaser from "../components/GuessTeaser";
import GameRoller from "../components/GameRoller";
import Icon from "../components/Icon";
import PartnerStudio from "../components/PartnerStudio";
import Shelf from "../components/Shelf";
import SpinShelf from "../components/SpinShelf";
import Spotlight from "../components/Spotlight";
import { STUDIO } from "../content/profile";
import { useAsync } from "../hooks/useAsync";
import { useTitle } from "../hooks/useTitle";
import styles from "./HomePage.module.css";

const SPOTLIGHT_SIZE = 5;
const ARCADE_PREVIEW = 4;
const SPIN_SHELF_SIZE = 10;

async function loadHome() {
  const [top, playable, newest, coop, relaxing, studio, genres, mix] = await Promise.all([
    fetchGames({ sort: "critics", limit: 24 }),
    fetchGames({ playable: "1", sort: "newest", limit: 4 }),
    fetchGames({ sort: "newest", limit: 16 }),
    fetchGames({ tag: "Co-op", limit: 16 }),
    fetchGames({ tag: "Relaxing", limit: 16 }),
    fetchGames({ developer: STUDIO.name, sort: "newest", limit: 4 }),
    fetchGenres(),
    fetchRandomGames({ limit: SPIN_SHELF_SIZE }),
  ]);
  const spotlight = top.games.filter((game) => game.screenshots.length).slice(0, SPOTLIGHT_SIZE);
  return {
    spotlight,
    // Skip what the spotlight already shows.
    top: top.games.filter((game) => !spotlight.includes(game)),
    playable: playable.games,
    newest: newest.games,
    coop: coop.games,
    relaxing: relaxing.games,
    studio: studio.games,
    genres,
    mix,
  };
}

function HomePage() {
  useTitle("");
  const { data, error, reload } = useAsync(loadHome);

  if (error) {
    return (
      <div className="page">
        <h1>The shelves didn't load</h1>
        <p className={styles.failed}>{error.message}</p>
        <button type="button" className="btn btnPrimary" onClick={reload}>
          Try again
        </button>
      </div>
    );
  }
  if (!data) {
    return (
      <div className={styles.loading} role="status">
        Loading games…
      </div>
    );
  }

  return (
    <>
      <Spotlight games={data.spotlight} />
      <div className={`page ${styles.sections}`}>
        {data.mix.length > 2 ? <SpinShelf games={data.mix} /> : null}
        <GameOfTheDay />
        <GuessTeaser />
        <section aria-labelledby="arcade-title">
          <div className={styles.head}>
            <h2 id="arcade-title">Play in the arcade</h2>
            <Link className="textLink" to="/arcade">
              See all {ARCADE_GAMES.length} games
            </Link>
          </div>
          <ArcadeTiles games={ARCADE_GAMES.slice(0, ARCADE_PREVIEW)} />
        </section>

        {data.playable.length ? (
          <section aria-labelledby="playable-title">
            <h2 id="playable-title">Indie games to play in your browser</h2>
            <ul className={styles.playable}>
              {data.playable.map((game) => (
                <li key={game.id}>
                  <div className={styles.playArt}>
                    <Cover game={game} />
                  </div>
                  <div>
                    <h3>
                      <Link to={`/games/${game.id}`}>{game.title}</Link>
                    </h3>
                    <p>{game.description}</p>
                    <a
                      className="btn btnPrimary"
                      href={game.game_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Icon name="play" filled size={16} />
                      Play on itch.io
                      <span className="srOnly">: {game.title}, opens in a new tab</span>
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <Shelf title="Critics' favourites" games={data.top} to="/browse?sort=critics" />
        <GameRoller genres={data.genres} />
        <Shelf title="Newest releases" games={data.newest} to="/browse?sort=newest" />

        <section aria-labelledby="genres-title">
          <h2 id="genres-title">Browse by genre</h2>
          <ul className={styles.genres}>
            {data.genres.map(({ genre, count }) => (
              <li key={genre}>
                <Link to={`/browse?${new URLSearchParams({ genre })}`}>
                  {genre} <span>{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <Shelf title="Better with a friend" games={data.coop} to="/browse?tag=Co-op" />
        <Shelf title="Wind down" games={data.relaxing} to="/browse?tag=Relaxing" />
        <PartnerStudio games={data.studio} />
        <AboutDeveloper />
      </div>
    </>
  );
}

export default HomePage;
