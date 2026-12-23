const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function winningLine(cells) {
  return LINES.find(([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) ?? null;
}

const openCells = (cells) => cells.flatMap((value, index) => (value ? [] : [index]));

/** Result with best play for `mark`, who moves next. Quicker wins score higher. */
function evaluate(cells, mark, other) {
  if (winningLine(cells)) {
    return -1 - openCells(cells).length;
  }
  const open = openCells(cells);
  if (!open.length) {
    return 0;
  }
  return Math.max(...open.map((index) => -evaluate(cells.with(index, mark), other, mark)));
}

/** Perfect play, choosing at random between equally good moves. */
export function chooseCell(cells, mark, random = Math.random) {
  const other = mark === "X" ? "O" : "X";
  const scored = openCells(cells).map((index) => ({
    index,
    score: -evaluate(cells.with(index, mark), other, mark),
  }));
  const best = Math.max(...scored.map((option) => option.score));
  const options = scored.filter((option) => option.score === best);
  return options[Math.floor(random() * options.length)].index;
}
