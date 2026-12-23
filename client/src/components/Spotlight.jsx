import { useState } from "react";
import { Link } from "react-router-dom";
import { thumbnail } from "../lib/images";
import SaveButton from "./SaveButton";
import Scores from "./Scores";
import styles from "./Spotlight.module.css";

/** Full-width feature: pick a game on the right to bring it on stage. */
function Spotlight({ games }) {
  const [index, setIndex] = useState(0);
  const game = games[index];

  if (!game) {
    return null;
  }

  return (
    <section className={styles.stage} aria-label="Featured games">
      <div className={styles.backdrop}>
        <div className="parallax">
          <img key={game.id} src={game.screenshots[0]} alt="" />
        </div>
      </div>
      <div className={styles.inner}>
        <div className={styles.copy} aria-live="polite">
          <h1>{game.title}</h1>
          <p className={styles.blurb}>{game.description}</p>
          <Scores game={game} />
          <div className={styles.actions}>
            <Link className="btn btnPrimary" to={`/games/${game.id}`}>
              Take a look
            </Link>
            <SaveButton game={game} />
          </div>
        </div>
        <ul className={styles.picker}>
          {games.map((option, optionIndex) => (
            <li key={option.id}>
              <button
                type="button"
                aria-pressed={optionIndex === index}
                onClick={() => setIndex(optionIndex)}
              >
                <img src={thumbnail(option.screenshots[0])} alt="" />
                <span>{option.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default Spotlight;
