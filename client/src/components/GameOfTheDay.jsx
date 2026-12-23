import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchGameOfTheDay } from "../api";
import { useAsync } from "../hooks/useAsync";
import SaveButton from "./SaveButton";
import Scores from "./Scores";
import styles from "./GameOfTheDay.module.css";

const MINUTE_MS = 60000;

function formatTimeLeft(ms) {
  const minutes = Math.max(1, Math.ceil(ms / MINUTE_MS));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

function GameOfTheDay() {
  const { data, reload } = useAsync(fetchGameOfTheDay);
  const [now, setNow] = useState(() => Date.now());
  const nextAt = data ? Date.parse(data.next_at) : null;

  useEffect(() => {
    if (!nextAt) {
      return undefined;
    }
    setNow(Date.now());
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= nextAt) {
        reload();
      }
    }, MINUTE_MS);
    return () => clearInterval(timer);
  }, [nextAt, reload]);

  // An extra on the page: if it can't load, the rest carries on without it.
  if (!data?.game) {
    return null;
  }
  const { game } = data;

  return (
    <section className={styles.today} aria-labelledby="today-title">
      <div className={styles.art}>
        <img src={game.screenshots[0]} alt="" />
      </div>
      <div className={styles.copy}>
        <div className={styles.head}>
          <h2 id="today-title">Game of the day</h2>
          <p>Next pick in {formatTimeLeft(nextAt - now)}</p>
        </div>
        <h3>{game.title}</h3>
        <p className={styles.facts}>
          {game.genre}, {game.release_year}
        </p>
        <p className={styles.description}>{game.description}</p>
        <Scores game={game} />
        <div className={styles.actions}>
          <Link className="btn btnPrimary" to={`/games/${game.id}`}>
            See today's game
          </Link>
          <SaveButton game={game} />
        </div>
      </div>
    </section>
  );
}

export default GameOfTheDay;
