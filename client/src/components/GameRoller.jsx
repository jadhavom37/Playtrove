import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchRandomGames } from "../api";
import Cover from "./Cover";
import styles from "./GameRoller.module.css";

const REEL_SIZE = 18;
// Leaves a few covers after the winner so the reel never shows an empty end.
const TRAILING = 5;
const SPIN_MS = 2600;

function GameRoller({ genres }) {
  const [genre, setGenre] = useState("");
  const [reel, setReel] = useState([]);
  const [phase, setPhase] = useState("idle");
  const [error, setError] = useState("");
  const track = useRef(null);

  const winnerIndex = Math.max(0, reel.length - 1 - TRAILING);
  const winner = reel[winnerIndex];

  async function roll() {
    setError("");
    setPhase("loading");
    try {
      const games = await fetchRandomGames({ genre, limit: REEL_SIZE });
      if (!games.length) {
        throw new Error("No games to roll in that genre yet.");
      }
      setReel(games);
      setPhase("spinning");
    } catch (rollError) {
      setError(rollError.message);
      setPhase("idle");
    }
  }

  useLayoutEffect(() => {
    if (phase !== "spinning") {
      return;
    }
    const strip = track.current;
    const target = strip.children[winnerIndex];
    const offset =
      target.offsetLeft + target.offsetWidth / 2 - strip.parentElement.clientWidth / 2;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip.animate(
      [{ transform: "translateX(0)" }, { transform: `translateX(${-offset}px)` }],
      { duration: still ? 0 : SPIN_MS, easing: "cubic-bezier(0.12, 0.7, 0.1, 1)", fill: "forwards" }
    );
  }, [phase, reel, winnerIndex]);

  useEffect(() => {
    if (phase !== "spinning") {
      return undefined;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setPhase("done"), still ? 0 : SPIN_MS);
    return () => clearTimeout(timer);
  }, [phase, reel]);

  const busy = phase === "loading" || phase === "spinning";

  return (
    <section className={styles.roller} aria-labelledby="roller-title">
      <div className={styles.controls}>
        <h2 id="roller-title">Can't decide? Roll for it</h2>
        <p>Choose a genre or leave it wide open, and the reel picks your next game.</p>
        <div className={styles.row}>
          <label className="srOnly" htmlFor="roller-genre">
            Genre to roll
          </label>
          <select
            id="roller-genre"
            className="field"
            value={genre}
            onChange={(event) => setGenre(event.target.value)}
          >
            <option value="">Any genre</option>
            {genres.map((option) => (
              <option key={option.genre}>{option.genre}</option>
            ))}
          </select>
          <button type="button" className="btn btnPrimary" onClick={roll} disabled={busy}>
            {busy ? "Rolling…" : phase === "done" ? "Roll again" : "Roll"}
          </button>
        </div>
        <div className={styles.result} role="status">
          {error ? <p className="errorText">{error}</p> : null}
          {phase === "done" && winner ? (
            <p>
              You got{" "}
              <Link className="textLink" to={`/games/${winner.id}`}>
                {winner.title}
              </Link>
              . {winner.description}
            </p>
          ) : null}
        </div>
      </div>
      <div className={styles.window} aria-hidden="true">
        <div className={styles.track} ref={track}>
          {reel.length
            ? reel.map((game, index) => (
                <div
                  key={game.id}
                  className={styles.tile}
                  data-winner={phase === "done" && index === winnerIndex}
                >
                  <Cover game={game} eager />
                </div>
              ))
            : Array.from({ length: 7 }, (_, index) => <div key={index} className={styles.tile} />)}
        </div>
        <div className={styles.marker} />
      </div>
    </section>
  );
}

export default GameRoller;
