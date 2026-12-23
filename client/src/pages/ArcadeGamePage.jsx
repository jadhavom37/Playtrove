import { Suspense } from "react";
import { Link, useParams } from "react-router-dom";
import { ARCADE_GAMES } from "../arcade/registry";
import ArcadeTiles from "../components/ArcadeTiles";
import { useTitle } from "../hooks/useTitle";
import styles from "./ArcadePage.module.css";
import NotFoundPage from "./NotFoundPage";

const MORE = 4;

function ArcadeGamePage() {
  const { slug } = useParams();
  const index = ARCADE_GAMES.findIndex((game) => game.slug === slug);
  const entry = ARCADE_GAMES[index];
  useTitle(entry && `Play ${entry.title} online free`);

  if (!entry) {
    return <NotFoundPage />;
  }
  const { Game } = entry;
  // The next few in the list, wrapping round, so every game gets suggested.
  const others = [...ARCADE_GAMES.slice(index + 1), ...ARCADE_GAMES.slice(0, index)].slice(0, MORE);

  return (
    <div className={`page ${styles.game}`}>
      <header>
        <Link className="textLink" to="/arcade">
          All arcade games
        </Link>
        <h1>{entry.title}</h1>
      </header>
      <Suspense key={slug} fallback={<p role="status">Setting up the board…</p>}>
        <Game />
      </Suspense>
      <section className={styles.rules}>
        <h2>How to play</h2>
        <ul>
          {entry.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Play something else</h2>
        <ArcadeTiles games={others} />
      </section>
    </div>
  );
}

export default ArcadeGamePage;
