import { useId, useRef } from "react";
import { Link } from "react-router-dom";
import GameCard from "./GameCard";
import Icon from "./Icon";
import styles from "./Shelf.module.css";

/** A sideways-scrolling row of games. */
function Shelf({ title, games, to }) {
  const track = useRef(null);
  const headingId = useId();

  if (!games.length) {
    return null;
  }

  function scroll(direction) {
    track.current.scrollBy({ left: direction * track.current.clientWidth * 0.8, behavior: "smooth" });
  }

  return (
    <section aria-labelledby={headingId}>
      <div className={styles.head}>
        <h2 id={headingId}>{title}</h2>
        {to ? (
          <Link to={to} className="textLink">
            See all<span className="srOnly"> {title}</span>
          </Link>
        ) : null}
        <div className={styles.arrows}>
          <button type="button" onClick={() => scroll(-1)} aria-label={`Scroll ${title} back`}>
            <Icon name="left" />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label={`Scroll ${title} forward`}>
            <Icon name="right" />
          </button>
        </div>
      </div>
      <ul className={styles.track} ref={track}>
        {games.map((game) => (
          <li key={game.id}>
            <GameCard game={game} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default Shelf;
