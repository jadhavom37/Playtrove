import { useEffect, useState } from "react";
import styles from "../Arcade.module.css";
import Dice, { rollDie } from "../Dice";
import PlayerSetup from "../PlayerSetup";
import {
  COLORS,
  HOME,
  HOME_COLUMNS,
  SAFE,
  TRACK,
  YARDS,
  chooseToken,
  createGame,
  endTurn,
  movableTokens,
  move,
  roll,
  tokenSquare,
} from "../logic/ludo";

const FILLS = ["#e5533d", "#3fa66b", "#f2b632", "#4a8fe0"];
// With two players, sit on opposite corners.
const SEATS = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
const COMPUTER_DELAY = 750;
const PASS_DELAY = 1300;
const STAR = "M0-.34 .1-.11 .34-.1 .15.06 .21.3 0 .16-.21.3-.15.06-.34-.1-.1-.11z";

/** Tokens sharing a square fan out so each stays visible. */
function offsets(tokens) {
  const groups = new Map();
  for (const token of tokens) {
    const key = token.square.join();
    groups.set(key, [...(groups.get(key) || []), token]);
  }
  return [...groups.values()].flatMap((group) =>
    group.map((token, index) => ({
      ...token,
      x: token.square[1] + 0.5 + (group.length > 1 ? (index % 2 ? 0.2 : -0.2) : 0),
      y: token.square[0] + 0.5 + (group.length > 2 ? (index > 1 ? 0.2 : -0.2) : 0),
      size: group.length > 1 ? 0.27 : 0.38,
    }))
  );
}

function Board({ game, choices, onChoose }) {
  const tokens = offsets(
    game.players.flatMap((player, playerIndex) =>
      player.tokens.map((position, token) => ({
        id: `${player.color}-${token}`,
        color: player.color,
        token,
        position,
        square: tokenSquare(player.color, token, position),
        choice: playerIndex === game.turn && choices.includes(token),
      }))
    )
  );

  return (
    <svg className={styles.board} viewBox="0 0 15 15" role="group" aria-label="Ludo board">
      <rect width="15" height="15" fill="#f6f1e4" />
      {YARDS.map(([row, column], color) => (
        <g key={color}>
          <rect x={column} y={row} width="6" height="6" fill={FILLS[color]} />
          <rect x={column + 0.8} y={row + 0.8} width="4.4" height="4.4" rx=".6" fill="#f6f1e4" />
          {[0, 1, 2, 3].map((token) => {
            const [y, x] = tokenSquare(color, token, -1);
            return (
              <circle key={token} cx={x + 0.5} cy={y + 0.5} r=".62" fill={FILLS[color]} opacity=".3" />
            );
          })}
        </g>
      ))}
      {TRACK.map(([row, column], index) => {
        const color = COLORS.findIndex(({ start }) => start === index);
        return (
          <g key={index}>
            <rect
              x={column}
              y={row}
              width="1"
              height="1"
              fill={color >= 0 ? FILLS[color] : "#fffdf7"}
              stroke="#b9ad93"
              strokeWidth=".04"
            />
            {SAFE.has(index) ? (
              <path
                d={STAR}
                transform={`translate(${column + 0.5} ${row + 0.5})`}
                fill={color >= 0 ? "#fffdf7" : "#b9ad93"}
              />
            ) : null}
          </g>
        );
      })}
      {HOME_COLUMNS.map((squares, color) =>
        squares
          .slice(0, 5)
          .map(([row, column]) => (
            <rect
              key={`${row}-${column}`}
              x={column}
              y={row}
              width="1"
              height="1"
              fill={FILLS[color]}
              stroke="#b9ad93"
              strokeWidth=".04"
            />
          ))
      )}
      {["6,6 7.5,7.5 6,9", "6,6 9,6 7.5,7.5", "9,6 9,9 7.5,7.5", "6,9 9,9 7.5,7.5"].map(
        (points, color) => (
          <polygon key={points} points={points} fill={FILLS[color]} />
        )
      )}
      {tokens.map(({ id, color, token, position, x, y, size, choice }) => (
        <g
          key={id}
          className={styles.token}
          data-choice={choice}
          style={{ transform: `translate(${x}px, ${y}px)` }}
          role={choice ? "button" : "img"}
          tabIndex={choice ? 0 : undefined}
          aria-label={`${COLORS[color].name} token ${token + 1}, ${
            position < 0 ? "in the yard" : position === HOME ? "home" : `${position} steps along`
          }`}
          onClick={choice ? () => onChoose(token) : undefined}
          onKeyDown={
            choice
              ? (event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onChoose(token);
                  }
                }
              : undefined
          }
        >
          {choice ? <circle className={styles.halo} r={size + 0.16} /> : null}
          <circle r={size} fill={FILLS[color]} stroke="#24100a" strokeWidth=".07" />
          <text y=".1" fontSize={size * 0.8} textAnchor="middle" fill="#24100a" fontWeight="700">
            {COLORS[color].name[0]}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Ludo() {
  const [game, setGame] = useState(null);
  const player = game?.players[game.turn];

  useEffect(() => {
    if (!game || game.phase === "over") {
      return undefined;
    }
    if (game.phase === "pass") {
      const timer = setTimeout(() => setGame(endTurn(game)), PASS_DELAY);
      return () => clearTimeout(timer);
    }
    if (!game.players[game.turn].computer) {
      return undefined;
    }
    const timer = setTimeout(
      () => setGame(game.phase === "roll" ? roll(game, rollDie()) : move(game, chooseToken(game))),
      COMPUTER_DELAY
    );
    return () => clearTimeout(timer);
  }, [game]);

  if (!game) {
    return (
      <PlayerSetup
        onStart={(players) =>
          setGame(
            createGame(
              players.map((entry, index) => ({ ...entry, color: SEATS[players.length][index] }))
            )
          )
        }
      />
    );
  }

  const over = game.phase === "over";
  const myTurn = !player.computer && !over;
  const choices = myTurn ? movableTokens(game) : [];
  const name = COLORS[player.color].name;

  return (
    <div className={styles.table}>
      <Board
        game={game}
        choices={choices}
        onChoose={(token) => setGame((current) => move(current, token))}
      />
      <div className={styles.side}>
        <p className={styles.turn} style={{ "--player": FILLS[player.color] }}>
          {over ? `${name} wins!` : `${name}'s turn${player.computer ? " (computer)" : ""}`}
        </p>
        {over ? null : (
          <Dice
            value={game.die}
            color={FILLS[player.color]}
            disabled={!myTurn || game.phase !== "roll"}
            onRoll={() =>
              setGame((current) => (current.phase === "roll" ? roll(current, rollDie()) : current))
            }
          />
        )}
        <p className={styles.message} role="status">
          {game.message}
          {choices.length ? " Pick a glowing token to move." : ""}
        </p>
        <ul className={styles.standings}>
          {game.players.map((entry) => (
            <li key={entry.color} style={{ "--player": FILLS[entry.color] }}>
              {COLORS[entry.color].name}
              {entry.computer ? " (computer)" : ""}
              <b>{entry.tokens.filter((position) => position === HOME).length}/4 home</b>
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

export default Ludo;
