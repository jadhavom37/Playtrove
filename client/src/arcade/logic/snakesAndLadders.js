export const GOAL = 100;

export const LADDERS = { 4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92 };
export const SNAKES = { 27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 76: 58, 89: 53, 99: 41 };

/** Centre of a square on a 10 by 10 board; rows alternate direction. */
export function squareCentre(square) {
  if (square < 1) {
    return [-0.5, 9.5];
  }
  const row = Math.floor((square - 1) / 10);
  const step = (square - 1) % 10;
  return [(row % 2 ? 9 - step : step) + 0.5, 9.5 - row];
}

export function createGame(players) {
  return {
    players: players.map((player) => ({ ...player, position: 0 })),
    turn: 0,
    die: null,
    phase: "roll",
    message: "",
  };
}

const setPosition = (state, position) =>
  state.players.map((player, index) => (index === state.turn ? { ...player, position } : player));

const nextTurn = (state) => ({
  ...state,
  turn: (state.turn + 1) % state.players.length,
  phase: "roll",
});

export function roll(state, die) {
  const { name, position } = state.players[state.turn];
  const target = position + die;
  if (target > GOAL) {
    return nextTurn({
      ...state,
      die,
      message: `${name} rolled ${die} but needs exactly ${GOAL - position}.`,
    });
  }

  const next = { ...state, die, players: setPosition(state, target) };
  if (target === GOAL) {
    return { ...next, phase: "over", message: `${name} rolled ${die} and wins!` };
  }
  if (LADDERS[target]) {
    return { ...next, phase: "slide", message: `${name} rolled ${die} and found a ladder!` };
  }
  if (SNAKES[target]) {
    return { ...next, phase: "slide", message: `${name} rolled ${die} and met a snake!` };
  }
  return nextTurn({ ...next, message: `${name} rolled ${die} and moves to ${target}.` });
}

/** Finishes the ladder or snake that the last roll landed on. */
export function slide(state) {
  const { name, position } = state.players[state.turn];
  const target = LADDERS[position] ?? SNAKES[position] ?? position;
  const verb = target > position ? "climbs up" : "slides down";
  return nextTurn({
    ...state,
    players: setPosition(state, target),
    message: `${name} ${verb} to ${target}.`,
  });
}
