import { useEffect, useState } from "react";
import styles from "../Arcade.module.css";
import OpponentToggle from "../OpponentToggle";
import { chooseCell, winningLine } from "../logic/ticTacToe";

const EMPTY = Array(9).fill(null);

function TicTacToe() {
  const [cells, setCells] = useState(EMPTY);
  const [computer, setComputer] = useState(true);
  const line = winningLine(cells);
  const full = cells.every(Boolean);
  const over = Boolean(line) || full;
  const mark = cells.filter(Boolean).length % 2 ? "O" : "X";
  const waiting = computer && mark === "O" && !over;

  useEffect(() => {
    if (!waiting) {
      return undefined;
    }
    const timer = setTimeout(() => setCells(cells.with(chooseCell(cells, "O"), "O")), 450);
    return () => clearTimeout(timer);
  }, [waiting, cells]);

  let message = computer ? "Your turn. You play X." : `${mark}'s turn.`;
  if (line) {
    message = computer && cells[line[0]] === "O" ? "The computer wins." : `${cells[line[0]]} wins!`;
  } else if (full) {
    message = computer ? "A draw. Against this computer, that's a good result." : "A draw.";
  } else if (waiting) {
    message = "The computer is thinking.";
  }

  return (
    <div className={styles.table}>
      <div className={styles.ticTacToe}>
        {cells.map((value, index) => (
          <button
            key={index}
            type="button"
            data-mark={value}
            data-win={Boolean(line?.includes(index))}
            disabled={Boolean(value) || over || waiting}
            aria-label={`Row ${Math.floor(index / 3) + 1}, column ${(index % 3) + 1}: ${value || "empty"}`}
            onClick={() => setCells(cells.with(index, mark))}
          >
            {value}
          </button>
        ))}
      </div>
      <div className={styles.side}>
        <OpponentToggle
          computer={computer}
          onChange={(next) => {
            setComputer(next);
            setCells(EMPTY);
          }}
        />
        <p className={styles.message} role="status">
          {message}
        </p>
        <button type="button" className="btn btnPrimary" onClick={() => setCells(EMPTY)}>
          New game
        </button>
      </div>
    </div>
  );
}

export default TicTacToe;
