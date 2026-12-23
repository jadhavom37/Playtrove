import { useEffect, useState } from "react";
import styles from "../Arcade.module.css";
import Dice, { rollDie } from "../Dice";
import PlayerSetup from "../PlayerSetup";
import { LADDERS, SNAKES, createGame, roll, slide, squareCentre } from "../logic/snakesAndLadders";

const PLAYERS = [
  { name: "Red", color: "#e5533d" },
  { name: "Blue", color: "#4a8fe0" },
  { name: "Green", color: "#3fa66b" },
  { name: "Purple", color: "#a66bd4" },
];
const SNAKE_COLORS = ["#2f8f5b", "#c4502b", "#7a55b5", "#b8862b"];
const COMPUTER_DELAY = 1000;
const SLIDE_DELAY = 750;

function Ladder({ from, to }) {
  const [x1, y1] = squareCentre(from);
  const [x2, y2] = squareCentre(to);
  const length = Math.hypot(x2 - x1, y2 - y1);
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const rungs = Math.floor(length / 0.42);
  return (
    <g transform={`translate(${x1} ${y1}) rotate(${angle})`} stroke="#8a5a2b" strokeLinecap="round">
      <path d={`M0-.17H${length}M0 .17H${length}`} strokeWidth=".09" />
      {Array.from({ length: rungs }, (_, index) => {
        const x = ((index + 0.5) * length) / rungs;
        return <path key={index} d={`M${x}-.17V.17`} strokeWidth=".07" />;
      })}
    </g>
  );
}

function Snake({ from, to, color }) {
  const [x1, y1] = squareCentre(from);
  const [x2, y2] = squareCentre(to);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  const nx = (-dy / length) * 0.7;
  const ny = (dx / length) * 0.7;
  const at = (t, side) => `${x1 + dx * t + nx * side} ${y1 + dy * t + ny * side}`;
  return (
    <g fill="none" strokeLinecap="round">
      <path
        d={`M${x1} ${y1}C${at(0.2, 1)} ${at(0.35, 1)} ${at(0.5, 0)}S${at(0.8, -1)} ${x2} ${y2}`}
        stroke={color}
        strokeWidth=".24"
      />
      <circle cx={x1} cy={y1} r=".25" fill={color} />
      <circle cx={x1 - 0.09} cy={y1 - 0.06} r=".06" fill="#fff" />
      <circle cx={x1 + 0.09} cy={y1 - 0.06} r=".06" fill="#fff" />
    </g>
  );
}

function Board({ players }) {
  return (
    <svg className={styles.board} viewBox="-1 0 11 10" role="img" aria-label="Snakes and Ladders board">
      {Array.from({ length: 100 }, (_, index) => {
        const [x, y] = squareCentre(index + 1);
        return (
          <g key={index}>
            <rect
              x={x - 0.5}
              y={y - 0.5}
              width="1"
              height="1"
              fill={(Math.floor(x) + Math.floor(y)) % 2 ? "#f6e3b8" : "#fffaf0"}
            />
            <text x={x - 0.43} y={y - 0.24} fontSize=".23" fill="#5b4a2f">
              {index + 1}
            </text>
          </g>
        );
      })}
      {Object.entries(LADDERS).map(([from, to]) => (
        <Ladder key={from} from={Number(from)} to={to} />
      ))}
      {Object.entries(SNAKES).map(([from, to], index) => (
        <Snake
          key={from}
          from={Number(from)}
          to={to}
          color={SNAKE_COLORS[index % SNAKE_COLORS.length]}
        />
      ))}
      {players.map((player, index) => {
        const [x, y] = squareCentre(player.position);
        // Each player keeps a corner of the square, so nobody is hidden.
        const px = x + (index % 2 ? 0.2 : -0.2);
        const py = y + (index > 1 ? 0.22 : -0.12);
        return (
          <g
            key={player.name}
            className={styles.token}
            style={{ transform: `translate(${px}px, ${py}px)` }}
          >
            <circle r=".22" fill={player.color} stroke="#24100a" strokeWidth=".06" />
            <text y=".08" fontSize=".22" textAnchor="middle" fill="#24100a" fontWeight="700">
              {player.name[0]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function SnakesAndLadders() {
  const [game, setGame] = useState(null);

  useEffect(() => {
    if (!game || game.phase === "over") {
      return undefined;
    }
    if (game.phase === "slide") {
      const timer = setTimeout(() => setGame(slide(game)), SLIDE_DELAY);
      return () => clearTimeout(timer);
    }
    if (!game.players[game.turn].computer) {
      return undefined;
    }
    const timer = setTimeout(() => setGame(roll(game, rollDie())), COMPUTER_DELAY);
    return () => clearTimeout(timer);
  }, [game]);

  if (!game) {
    return (
      <PlayerSetup
        onStart={(players) =>
          setGame(createGame(players.map((entry, index) => ({ ...entry, ...PLAYERS[index] }))))
        }
      />
    );
  }

  const player = game.players[game.turn];
  const over = game.phase === "over";

  return (
    <div className={styles.table}>
      <Board players={game.players} />
      <div className={styles.side}>
        <p className={styles.turn} style={{ "--player": player.color }}>
          {over ? `${player.name} wins!` : `${player.name}'s turn${player.computer ? " (computer)" : ""}`}
        </p>
        {over ? null : (
          <Dice
            value={game.die}
            color={player.color}
            disabled={player.computer || game.phase !== "roll"}
            onRoll={() =>
              setGame((current) => (current.phase === "roll" ? roll(current, rollDie()) : current))
            }
          />
        )}
        <p className={styles.message} role="status">
          {game.message}
        </p>
        <ul className={styles.standings}>
          {game.players.map((entry) => (
            <li key={entry.name} style={{ "--player": entry.color }}>
              {entry.name}
              {entry.computer ? " (computer)" : ""}
              <b>{entry.position || "Start"}</b>
            </li>
          ))}
        </ul>
        <button type="button" className="btn" onClick={() => setGame(null)}>
          New game
        </button>
      </div>
    </div>
  );
}

export default SnakesAndLadders;
