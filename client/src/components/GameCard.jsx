import { useState } from "react";
import { Link } from "react-router-dom";
import { thumbnail } from "../lib/images";
import Cover from "./Cover";
import SaveButton from "./SaveButton";
import Scores from "./Scores";
import styles from "./GameCard.module.css";

/** Moving a mouse across the cover scrubs through the game's screenshots. */
function GameCard({ game }) {
  const [shot, setShot] = useState(null);
  const shots = game.screenshots;

  function handlePointerMove(event) {
    if (event.pointerType !== "mouse" || !shots.length) {
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const position = (event.clientX - box.left) / box.width;
    setShot(Math.min(shots.length - 1, Math.max(0, Math.floor(position * shots.length))));
  }

  return (
    // The title link stretches over the card, so the whole card listens.
    <article
      className={styles.card}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setShot(null)}
    >
      <div className={styles.art}>
        <Cover game={game} />
        {shot === null ? null : (
          <div className={styles.preview} aria-hidden="true">
            {shots.map((url, index) => (
              <img key={url} src={thumbnail(url)} alt="" data-active={index === shot} />
            ))}
            <div className={styles.ticks}>
              {shots.map((url, index) => (
                <i key={url} data-active={index === shot} />
              ))}
            </div>
          </div>
        )}
      </div>
      <div className={styles.save}>
        <SaveButton game={game} compact />
      </div>
      <h3 className={styles.title}>
        <Link to={`/games/${game.id}`}>{game.title}</Link>
      </h3>
      <p className={styles.meta}>
        {game.genre}, {game.release_year}
      </p>
      <Scores game={game} />
    </article>
  );
}

export default GameCard;
