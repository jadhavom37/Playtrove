import { useState } from "react";
import styles from "../Arcade.module.css";
import { MINES, SIZE, countMines, createGame, reveal, toggleFlag } from "../logic/minesweeper";

const NUMBER_COLORS = [
  "",
  "#8cc4ff",
  "#8fd694",
  "#ff9c8a",
  "#d3a8ff",
  "#ffcf5c",
  "#7fe0d8",
  "#ffffff",
  "#ffffff",
];

function Minesweeper() {
  const [game, setGame] = useState(createGame);
  const [flagging, setFlagging] = useState(false);
  const over = game.status === "won" || game.status === "lost";

  const flag = (index) => setGame((current) => toggleFlag(current, index));

  function describe(index) {
    const place = `Row ${Math.floor(index / SIZE) + 1}, column ${(index % SIZE) + 1}`;
    if (!game.open.has(index)) {
      return `${place}: ${game.flags.has(index) ? "flagged" : "closed"}`;
    }
    return `${place}: ${game.mines.has(index) ? "mine" : `${countMines(game.mines, index)} nearby`}`;
  }

  const message = {
    ready: "Pick any square to begin.",
    playing: "",
    won: "Field cleared. You win!",
    lost: "Boom. That was a mine.",
  }[game.status];

  return (
    <div className={styles.table}>
      <div className={styles.mines}>
        {Array.from({ length: SIZE * SIZE }, (_, index) => {
          const open = game.open.has(index);
          const mine = open && game.mines.has(index);
          const count = open && !mine ? countMines(game.mines, index) : 0;
          return (
            <button
              key={index}
              type="button"
              data-open={open}
              data-mine={mine}
              aria-label={describe(index)}
              disabled={over}
              style={count ? { color: NUMBER_COLORS[count] } : undefined}
              onClick={() =>
                flagging ? flag(index) : setGame((current) => reveal(current, index))
              }
              onContextMenu={(event) => {
                event.preventDefault();
                flag(index);
              }}
            >
              {count || ""}
              {mine ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="6" fill="currentColor" />
                  <path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19" stroke="currentColor" strokeWidth="2" />
                </svg>
              ) : null}
              {!open && game.flags.has(index) ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 3v18" stroke="currentColor" strokeWidth="2.5" />
                  <path d="M8 4l11 4.5L8 13z" fill="currentColor" />
                </svg>
              ) : null}
            </button>
          );
        })}
      </div>
      <div className={styles.side}>
        <p className={styles.scoreLine}>
          Mines left <b>{MINES - game.flags.size}</b>
        </p>
        <p className={styles.message} role="status">
          {message}
        </p>
        <button
          type="button"
          className="btn"
          aria-pressed={flagging}
          onClick={() => setFlagging((current) => !current)}
        >
          Flag mode: {flagging ? "on" : "off"}
        </button>
        <button type="button" className="btn btnPrimary" onClick={() => setGame(createGame())}>
          New game
        </button>
      </div>
    </div>
  );
}

export default Minesweeper;
