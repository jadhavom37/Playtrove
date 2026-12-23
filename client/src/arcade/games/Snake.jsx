import { useEffect, useState } from "react";
import styles from "../Arcade.module.css";
import { SIZE, createGame, step, turn } from "../logic/snake";
import { useBestScore } from "../useBestScore";
import { useDirections } from "../useDirections";

const START_DELAY = 170;
const MIN_DELAY = 75;
const PAD = [
  ["up", "M12 5l7 9H5z"],
  ["left", "M5 12l9-7v14z"],
  ["down", "M12 19l-7-9h14z"],
  ["right", "M19 12l-9 7V5z"],
];

function Snake() {
  const [game, setGame] = useState(createGame);
  const [running, setRunning] = useState(false);
  const [best, submitBest] = useBestScore("snake");
  const { score, over } = game;

  function steer(direction) {
    if (!over) {
      setRunning(true);
      setGame((current) => turn(current, direction));
    }
  }
  const swipe = useDirections(steer);

  useEffect(() => {
    if (!running || over) {
      return undefined;
    }
    const delay = Math.max(MIN_DELAY, START_DELAY - score * 4);
    const timer = setInterval(() => setGame((current) => step(current)), delay);
    return () => clearInterval(timer);
  }, [running, over, score]);

  useEffect(() => {
    if (over) {
      submitBest(score);
    }
  }, [over, score, submitBest]);

  useEffect(() => {
    function handleKey(event) {
      // A focused button already reacts to Space by itself.
      if (event.key === " " && !event.target.closest?.("button, a, input")) {
        event.preventDefault();
        setRunning((current) => !current);
      }
    }
    const pause = () => document.hidden && setRunning(false);
    window.addEventListener("keydown", handleKey);
    document.addEventListener("visibilitychange", pause);
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.removeEventListener("visibilitychange", pause);
    };
  }, []);

  function restart() {
    setGame(createGame());
    setRunning(true);
  }

  return (
    <div className={styles.table}>
      <svg
        className={styles.board}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label="Snake playing field"
        {...swipe}
      >
        <rect width={SIZE} height={SIZE} fill="#1d3a34" />
        {game.food ? (
          <circle cx={game.food[0] + 0.5} cy={game.food[1] + 0.5} r=".4" fill="#ff6f59" />
        ) : null}
        {game.body.map(([x, y], index) => (
          <rect
            key={`${x}-${y}`}
            x={x + 0.04}
            y={y + 0.04}
            width=".92"
            height=".92"
            rx=".28"
            fill={index ? "#8fd694" : "#ffcf5c"}
          />
        ))}
      </svg>
      <div className={styles.side}>
        <p className={styles.scoreLine}>
          Score <b>{score}</b> Best <b>{Math.max(best ?? 0, score)}</b>
        </p>
        <p className={styles.message} role="status">
          {over ? `Game over. You ate ${score}.` : running ? "" : "Press an arrow or Play to go."}
        </p>
        <button
          type="button"
          className="btn btnPrimary"
          onClick={over ? restart : () => setRunning((current) => !current)}
        >
          {over ? "Play again" : running ? "Pause" : "Play"}
        </button>
        <div className={styles.pad} role="group" aria-label="Steering">
          {PAD.map(([direction, path]) => (
            <button
              key={direction}
              type="button"
              data-direction={direction}
              aria-label={direction}
              onClick={() => steer(direction)}
            >
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <path d={path} fill="currentColor" />
              </svg>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Snake;
