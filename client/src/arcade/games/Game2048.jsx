import { useEffect, useState } from "react";
import styles from "../Arcade.module.css";
import { createGame, move } from "../logic/game2048";
import { useBestScore } from "../useBestScore";
import { useDirections } from "../useDirections";

const COLORS = {
  2: "#f3ead7",
  4: "#f1dcae",
  8: "#ffc27a",
  16: "#ffa463",
  32: "#ff8552",
  64: "#f56a43",
  128: "#ffcf5c",
  256: "#f2bd3c",
  512: "#9fd8a4",
  1024: "#6cc4a1",
  2048: "#7cb8f2",
};

function Game2048() {
  const [game, setGame] = useState(createGame);
  const [best, submitBest] = useBestScore("2048");
  const swipe = useDirections((direction) => setGame((current) => move(current, direction)));
  const { cells, score, over } = game;

  useEffect(() => submitBest(score), [score, submitBest]);

  const message = over
    ? `No moves left. You scored ${score}.`
    : cells.some((value) => value >= 2048)
      ? "You made 2048! Keep going if you like."
      : "";

  return (
    <div className={styles.table}>
      <div className={styles.grid2048} role="group" aria-label="2048 board" {...swipe}>
        {cells.map((value, index) => (
          <div
            key={index}
            data-digits={String(value).length}
            style={value ? { background: COLORS[value] || "#c79bf0" } : undefined}
          >
            {value || ""}
          </div>
        ))}
      </div>
      <div className={styles.side}>
        <p className={styles.scoreLine}>
          Score <b>{score}</b> Best <b>{best ?? 0}</b>
        </p>
        <p className={styles.message} role="status">
          {message}
        </p>
        <button type="button" className="btn btnPrimary" onClick={() => setGame(createGame())}>
          New game
        </button>
      </div>
    </div>
  );
}

export default Game2048;
