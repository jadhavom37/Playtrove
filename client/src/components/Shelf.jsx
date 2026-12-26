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
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.current.scrollBy({
      left: direction * track.current.clientWidth * 0.8,
      behavior: still ? "instant" : "smooth",
    });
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
          <button type="button" onClick={() => scroll(-1)} aria-label={`Scroll ${title} back`} data-tip="Scroll back" data-tip-side="end">
            <Icon name="left" />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label={`Scroll ${title} forward`} data-tip="Scroll forward" data-tip-side="end">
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
