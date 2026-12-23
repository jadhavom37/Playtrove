/*
 * Ludo rules, with no UI. A token's position counts steps from its own start:
 *   -1       in the yard
 *   0..50    on the shared track
 *   51..55   in its home column
 *   56       home
 */
export const YARD = -1;
export const LAST_TRACK = 50;
export const HOME = 56;
const TRACK_LENGTH = 52;

export const COLORS = [
  { name: "Red", start: 0 },
  { name: "Green", start: 13 },
  { name: "Yellow", start: 26 },
  { name: "Blue", start: 39 },
];

const range = (from, to) => {
  const step = from <= to ? 1 : -1;
  return Array.from({ length: Math.abs(to - from) + 1 }, (_, index) => from + index * step);
};

/** The shared track as [row, column], clockwise from red's start square. */
export const TRACK = [
  ...range(1, 5).map((column) => [6, column]),
  ...range(5, 0).map((row) => [row, 6]),
  [0, 7],
  ...range(0, 5).map((row) => [row, 8]),
  ...range(9, 14).map((column) => [6, column]),
  [7, 14],
  ...range(14, 9).map((column) => [8, column]),
  ...range(9, 14).map((row) => [row, 8]),
  [14, 7],
  ...range(14, 9).map((row) => [row, 6]),
  ...range(5, 0).map((column) => [8, column]),
  [7, 0],
  [6, 0],
];

/** Home columns, ending on the token's place in the centre. */
export const HOME_COLUMNS = [
  range(1, 6).map((column) => [7, column]),
  range(1, 6).map((row) => [row, 7]),
  range(13, 8).map((column) => [7, column]),
  range(13, 8).map((row) => [row, 7]),
];

export const YARDS = [
  [0, 0],
  [0, 9],
  [9, 9],
  [9, 0],
];

/** Tokens on these squares can't be captured. */
export const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export function trackIndex(color, position) {
  return position >= 0 && position <= LAST_TRACK
    ? (COLORS[color].start + position) % TRACK_LENGTH
    : null;
}

export function tokenSquare(color, token, position) {
  if (position === YARD) {
    const [row, column] = YARDS[color];
    return [row + 1.5 + Math.floor(token / 2) * 2, column + 1.5 + (token % 2) * 2];
  }
  if (position > LAST_TRACK) {
    return HOME_COLUMNS[color][position - LAST_TRACK - 1];
  }
  return TRACK[trackIndex(color, position)];
}

/** players: [{ color, computer }] in turn order. */
export function createGame(players) {
  return {
    players: players.map((player) => ({ ...player, tokens: [YARD, YARD, YARD, YARD] })),
    turn: 0,
    die: null,
    sixes: 0,
    phase: "roll",
    message: "",
  };
}

export function movableTokens(state) {
  if (state.phase !== "move") {
    return [];
  }
  return [0, 1, 2, 3].filter((token) => {
    const position = state.players[state.turn].tokens[token];
    return position === YARD ? state.die === 6 : position + state.die <= HOME;
  });
}

export function roll(state, die) {
  const name = COLORS[state.players[state.turn].color].name;
  const sixes = die === 6 ? state.sixes + 1 : 0;
  if (sixes === 3) {
    return { ...state, die, sixes, phase: "pass", message: `${name} rolled a third six and loses the turn.` };
  }
  const next = { ...state, die, sixes, phase: "move", message: `${name} rolled ${die}.` };
  if (!movableTokens(next).length) {
    return { ...next, phase: "pass", message: `${name} rolled ${die} and can't move.` };
  }
  return next;
}

export function endTurn(state) {
  return { ...state, turn: (state.turn + 1) % state.players.length, sixes: 0, phase: "roll" };
}

function capturedBy(state, color, position) {
  const square = trackIndex(color, position);
  if (square === null || SAFE.has(square)) {
    return [];
  }
  return state.players.flatMap((player, index) =>
    index === state.turn
      ? []
      : player.tokens.flatMap((other, token) =>
          trackIndex(player.color, other) === square ? [[index, token]] : []
        )
  );
}

export function move(state, token) {
  if (!movableTokens(state).includes(token)) {
    return state;
  }
  const player = state.players[state.turn];
  const name = COLORS[player.color].name;
  const from = player.tokens[token];
  const to = from === YARD ? 0 : from + state.die;
  const captured = capturedBy(state, player.color, to);

  const players = state.players.map((other, index) => ({
    ...other,
    tokens: other.tokens.map((position, otherToken) => {
      if (index === state.turn && otherToken === token) {
        return to;
      }
      return captured.some(([p, t]) => p === index && t === otherToken) ? YARD : position;
    }),
  }));
  const next = { ...state, players };

  if (players[state.turn].tokens.every((position) => position === HOME)) {
    return { ...next, phase: "over", message: `${name} wins!` };
  }
  if (captured.length) {
    return { ...next, phase: "roll", message: `${name} captures a token and rolls again.` };
  }
  if (to === HOME) {
    return { ...next, phase: "roll", message: `${name} brings a token home and rolls again.` };
  }
  if (state.die === 6) {
    return { ...next, phase: "roll", message: `${name} rolled 6 and goes again.` };
  }
  return endTurn({ ...next, message: `${name} moved ${state.die}.` });
}

/** Steps an opponent needs to land on this square, or Infinity if none can. */
function nearestThreat(state, color, position) {
  const square = trackIndex(color, position);
  if (square === null || SAFE.has(square)) {
    return Infinity;
  }
  const distances = state.players.flatMap((player, index) =>
    index === state.turn
      ? []
      : player.tokens.flatMap((other) => {
          const from = trackIndex(player.color, other);
          if (from === null) {
            return [];
          }
          const distance = (square - from + TRACK_LENGTH) % TRACK_LENGTH;
          return other + distance <= LAST_TRACK ? [distance] : [];
        })
  );
  return Math.min(Infinity, ...distances);
}

/** The computer's choice: capture, get home, leave the yard, then stay safe. */
export function chooseToken(state) {
  const player = state.players[state.turn];
  const score = (token) => {
    const from = player.tokens[token];
    const to = from === YARD ? 0 : from + state.die;
    let total = to / 10;
    if (capturedBy(state, player.color, to).length) total += 60;
    if (to === HOME) total += 50;
    if (from === YARD) total += 40;
    if (from <= LAST_TRACK && to > LAST_TRACK) total += 20;
    if (nearestThreat(state, player.color, from) <= 6) total += 15;
    if (nearestThreat(state, player.color, to) <= 6) total -= 15;
    return total;
  };
  return movableTokens(state).reduce((best, token) => (score(token) > score(best) ? token : best));
}
