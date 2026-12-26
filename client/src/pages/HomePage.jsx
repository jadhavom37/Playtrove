import { Suspense } from "react";
import { Link } from "react-router-dom";
import { ARCADE_GAMES } from "../arcade/registry";
import { fetchGames, fetchGenres } from "../api";
import AboutDeveloper from "../components/AboutDeveloper";
import GameOfTheDay from "../components/GameOfTheDay";
import GameStack from "../components/GameStack";
import GuessTeaser from "../components/GuessTeaser";
import Icon from "../components/Icon";
import PartnerStudio from "../components/PartnerStudio";
import Reveal from "../components/Reveal";
import Tagline from "../components/Tagline";
import TroveHero from "../components/TroveHero";
import { FAQ } from "../content/faq";
import { STEPS, TAGLINE } from "../content/home";
import { STUDIO } from "../content/profile";
import { useAsync } from "../hooks/useAsync";
import { useTitle } from "../hooks/useTitle";
import styles from "./HomePage.module.css";

const WALL_SIZE = 30;
const PER_RING = 8;
const NO_GAMES = [];
const DEMO = ARCADE_GAMES.find((game) => game.slug === "four-in-a-row");

async function loadHome() {
  const [top, playable, studio, genres] = await Promise.all([
    fetchGames({ sort: "critics", limit: WALL_SIZE }),
    fetchGames({ playable: "1", sort: "newest", limit: 4 }),
    fetchGames({ developer: STUDIO.name, sort: "newest", limit: 4 }),
    fetchGenres(),
  ]);
  // Our own games hang between the famous ones, one in each ring of the tunnel.
  const wall = top.games.filter((game) => !playable.games.some(({ id }) => id === game.id));
  playable.games.forEach((game, index) => wall.splice(index * PER_RING, 0, game));
  return {
    wall: wall.slice(0, WALL_SIZE),
    total: top.total,
    playable: playable.games,
    studio: studio.games,
    genres,
  };
}

function HomePage() {
  useTitle("");
  const { data, error, reload } = useAsync(loadHome);

  return (
    <>
      <TroveHero games={data?.wall ?? NO_GAMES} total={data?.total} />
      <div className={styles.sections}>
        {error ? (
          <div role="alert" className={styles.failed}>
            <p>The games didn't load. {error.message}</p>
            <button type="button" className="btn" onClick={reload}>
              Try again
            </button>
          </div>
        ) : null}

        <Reveal className={styles.block} aria-labelledby="play-title">
          <div className={styles.head}>
            <h2 id="play-title" className="heading-2">
              Play your first game right here
            </h2>
            <p className="body-3">
              Nothing to download. This is {DEMO.title}, one of {ARCADE_GAMES.length} arcade games
              that run in your browser. <Link to="/arcade">See them all</Link>
            </p>
          </div>
          <Suspense fallback={<div className={styles.waiting} role="status" aria-label="Setting up the board" />}>
            <DEMO.Game />
          </Suspense>
        </Reveal>

        <Reveal className={styles.block} aria-labelledby="daily-title">
          <div className={styles.head}>
            <h2 id="daily-title" className="heading-2">
              Something new every midnight
            </h2>
            <p className="body-3">One game worth knowing and one mystery to solve, every day.</p>
          </div>
          <div className={styles.daily}>
            <GameOfTheDay />
            <GuessTeaser />
          </div>
        </Reveal>

        <Tagline lines={TAGLINE} />

        <Reveal className={styles.block} aria-labelledby="steps-title">
          <h2 id="steps-title" className="heading-2">
            From mood to game in three steps
          </h2>
          <ol className={styles.steps}>
            {STEPS.map((step) => (
              <li key={step.title}>
                <h3 className="heading-5">{step.title}</h3>
                <p className="body-3">{step.text}</p>
              </li>
            ))}
          </ol>
        </Reveal>

        {data?.playable.length ? (
          <Reveal className={styles.block} aria-labelledby="own-title">
            <div className={styles.head}>
              <h2 id="own-title" className="heading-2">
                Games we made ourselves
              </h2>
              <p className="body-3">Built by the developer of this site, and free to play in your browser.</p>
            </div>
            <GameStack games={data.playable} />
          </Reveal>
        ) : null}

        {data?.studio.length ? (
          <Reveal>
            <PartnerStudio games={data.studio} />
          </Reveal>
        ) : null}

        {data ? (
          <Reveal className={styles.block} aria-labelledby="genres-title">
            <h2 id="genres-title" className="heading-2">
              Already know what you like?
            </h2>
            <ul className={styles.genres}>
              {data.genres.map(({ genre, count }) => (
                <li key={genre}>
                  <Link to={`/browse?${new URLSearchParams({ genre })}`}>
                    {genre} <span>{count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        ) : null}

        <Reveal className={styles.faq} aria-labelledby="faq-title">
          <h2 id="faq-title" className="heading-2">
            Good to know
          </h2>
          <div>
            {FAQ.map(({ question, answer }) => (
              <details key={question}>
                <summary>
                  {question}
                  <Icon name="plus" />
                </summary>
                {answer.split("\n\n").map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </details>
            ))}
          </div>
        </Reveal>

        <Reveal>
          <AboutDeveloper />
        </Reveal>

        <Reveal className={styles.last} aria-labelledby="last-title">
          <h2 id="last-title" className="heading-2">
            Your next game is in here
          </h2>
          <Link className="btn btnPrimary" to="/browse">
            Browse all {data?.total} games
          </Link>
          <p className="caption-2">Free, and no account needed</p>
        </Reveal>
      </div>
    </>
  );
}

export default HomePage;
