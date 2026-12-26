import { useEffect, useState } from "react";
import styles from "../Arcade.module.css";
import OpponentToggle from "../OpponentToggle";
import { COLUMNS, chooseColumn, createBoard, landing, winningCells } from "../logic/fourInARow";

const NAMES = [null, "Orange", "Yellow"];

function FourInARow() {
  const [board, setBoard] = useState(createBoard);
  const [computer, setComputer] = useState(true);
  const win = winningCells(board);
  const full = !board.includes(0);
  const over = Boolean(win) || full;
  const player = board.filter(Boolean).length % 2 ? 2 : 1;
  const waiting = computer && player === 2 && !over;

  useEffect(() => {
    if (!waiting) {
      return undefined;
    }
    const timer = setTimeout(
      () => setBoard(board.with(landing(board, chooseColumn(board, 2)), 2)),
      500
    );
    return () => clearTimeout(timer);
  }, [waiting, board]);

  function drop(column) {
    const index = landing(board, column);
    if (index >= 0 && !over && !waiting) {
      setBoard(board.with(index, player));
    }
  }

  let message = computer ? "Your turn. You're orange." : `${NAMES[player]}'s turn.`;
  if (win) {
    const winner = board[win[0]];
    message = computer ? (winner === 1 ? "You win." : "The computer wins.") : `${NAMES[winner]} wins.`;
  } else if (full) {
    message = "The board is full. It's a draw.";
  } else if (waiting) {
    message = "The computer is thinking.";
  }

  return (
    <div className={styles.table}>
      <div className={styles.four}>
        {Array.from({ length: COLUMNS }, (_, column) => {
          const discs = board.filter((_value, index) => index % COLUMNS === column);
          const described = discs.filter(Boolean).reverse().map((disc) => NAMES[disc]);
          return (
            <button
              key={column}
              type="button"
              disabled={over || waiting || landing(board, column) < 0}
              onClick={() => drop(column)}
              aria-label={`Column ${column + 1}, from the bottom: ${described.join(", ") || "empty"}`}
            >
              {discs.map((disc, row) => (
                <i
                  key={row}
                  data-disc={disc}
                  data-win={Boolean(win?.includes(row * COLUMNS + column))}
                />
              ))}
            </button>
          );
        })}
      </div>
      <div className={styles.side}>
        <OpponentToggle
          computer={computer}
          onChange={(next) => {
            setComputer(next);
            setBoard(createBoard());
          }}
        />
        <p className={styles.message} role="status">
          {message}
        </p>
        <button type="button" className="btn btnPrimary" onClick={() => setBoard(createBoard())}>
          New game
        </button>
      </div>
    </div>
  );
}

export default FourInARow;
