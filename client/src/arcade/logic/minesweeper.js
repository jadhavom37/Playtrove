export const SIZE = 9;
export const MINES = 10;

export function neighbours(index) {
  const row = Math.floor(index / SIZE);
  const column = index % SIZE;
  const result = [];
  for (let r = Math.max(0, row - 1); r <= Math.min(SIZE - 1, row + 1); r += 1) {
    for (let c = Math.max(0, column - 1); c <= Math.min(SIZE - 1, column + 1); c += 1) {
      if (r !== row || c !== column) {
        result.push(r * SIZE + c);
      }
    }
  }
  return result;
}

export function createGame() {
  return { mines: null, open: new Set(), flags: new Set(), status: "ready" };
}

/** Mines are placed after the first pick, which always opens a clear area. */
function placeMines(first, random) {
  const clear = new Set([first, ...neighbours(first)]);
  const options = Array.from({ length: SIZE * SIZE }, (_, i) => i).filter((i) => !clear.has(i));
  const mines = new Set();
  while (mines.size < MINES) {
    mines.add(...options.splice(Math.floor(random() * options.length), 1));
  }
  return mines;
}

export const countMines = (mines, index) => neighbours(index).filter((i) => mines.has(i)).length;

export function reveal(state, index, random = Math.random) {
  if (state.status === "lost" || state.status === "won") {
    return state;
  }
  if (state.flags.has(index) || state.open.has(index)) {
    return state;
  }
  const mines = state.mines ?? placeMines(index, random);
  if (mines.has(index)) {
    return { ...state, mines, open: new Set([...state.open, ...mines]), status: "lost" };
  }

  const open = new Set(state.open);
  const queue = [index];
  while (queue.length) {
    const current = queue.pop();
    if (!open.has(current) && !state.flags.has(current)) {
      open.add(current);
      if (!countMines(mines, current)) {
        queue.push(...neighbours(current));
      }
    }
  }
  const won = open.size === SIZE * SIZE - MINES;
  return { ...state, mines, open, status: won ? "won" : "playing" };
}

export function toggleFlag(state, index) {
  if (state.open.has(index) || state.status === "lost" || state.status === "won") {
    return state;
  }
  const flags = new Set(state.flags);
  if (!flags.delete(index)) {
    flags.add(index);
  }
  return { ...state, flags };
}
