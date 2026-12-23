export const COLUMNS = 7;
export const ROWS = 6;

const SEARCH_DEPTH = 5;
const WIN = 100000;
const CENTRE_FIRST = [3, 2, 4, 1, 5, 0, 6];

const WINDOWS = [];
for (let row = 0; row < ROWS; row += 1) {
  for (let column = 0; column < COLUMNS; column += 1) {
    for (const [dr, dc] of [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, -1],
    ]) {
      const endRow = row + dr * 3;
      const endColumn = column + dc * 3;
      if (endRow < ROWS && endColumn >= 0 && endColumn < COLUMNS) {
        WINDOWS.push([0, 1, 2, 3].map((i) => (row + dr * i) * COLUMNS + column + dc * i));
      }
    }
  }
}

export const createBoard = () => Array(COLUMNS * ROWS).fill(0);

/** Index a disc would land on, or -1 when the column is full. */
export function landing(board, column) {
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    if (!board[row * COLUMNS + column]) {
      return row * COLUMNS + column;
    }
  }
  return -1;
}

export function winningCells(board) {
  return (
    WINDOWS.find(
      (cells) => board[cells[0]] && cells.every((index) => board[index] === board[cells[0]])
    ) ?? null
  );
}

function heuristic(board, player) {
  let total = 0;
  for (const cells of WINDOWS) {
    let mine = 0;
    let theirs = 0;
    for (const index of cells) {
      if (board[index] === player) mine += 1;
      else if (board[index]) theirs += 1;
    }
    if (!theirs) total += [0, 1, 6, 30, 0][mine];
    if (!mine) total -= [0, 1, 6, 30, 0][theirs];
  }
  return total;
}

function search(board, player, depth, alpha, beta) {
  if (winningCells(board)) {
    return -WIN - depth;
  }
  if (!depth) {
    return heuristic(board, player);
  }
  let best = -Infinity;
  for (const column of CENTRE_FIRST) {
    const index = landing(board, column);
    if (index >= 0) {
      best = Math.max(
        best,
        -search(board.with(index, player), 3 - player, depth - 1, -beta, -Math.max(alpha, best))
      );
      if (best >= beta) {
        break;
      }
    }
  }
  return best === -Infinity ? 0 : best;
}

export function chooseColumn(board, player) {
  let best = -Infinity;
  let choice = -1;
  for (const column of CENTRE_FIRST) {
    const index = landing(board, column);
    if (index >= 0) {
      const score = -search(
        board.with(index, player),
        3 - player,
        SEARCH_DEPTH - 1,
        -Infinity,
        -best
      );
      if (choice < 0 || score > best) {
        best = score;
        choice = column;
      }
    }
  }
  return choice;
}
