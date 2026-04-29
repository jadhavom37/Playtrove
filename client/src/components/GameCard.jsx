import { Link } from "react-router-dom";
import styles from "./GameCard.module.css";

function GameCard({ game }) {
  return (
    <article className={styles.card}>
      <img className={styles.cover} src={game.cover_image_url} alt={game.title} />
      <div className={styles.body}>
        <h3>{game.title}</h3>
        <p className={styles.genre}>{game.genre}</p>
        <p className={styles.rating}>Average Rating: {game.average_rating}/10</p>
        <Link to={`/games/${game.id}`} className={styles.link}>
          View Details
        </Link>
        {game.game_url ? (
          <a
            href={game.game_url}
            target="_blank"
            rel="noreferrer"
            className={styles.playLink}
          >
            Play on itch.io
          </a>
        ) : null}
      </div>
    </article>
  );
}

export default GameCard;
