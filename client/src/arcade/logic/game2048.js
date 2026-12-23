export const SIZE = 4;

function addTile(cells, random) {
  const empty = cells.flatMap((value, index) => (value ? [] : [index]));
  const index = empty[Math.floor(random() * empty.length)];
  return cells.map((value, i) => (i === index ? (random() < 0.9 ? 2 : 4) : value));
}

export function createGame(random = Math.random) {
  const empty = Array(SIZE * SIZE).fill(0);
  return { cells: addTile(addTile(empty, random), random), score: 0, over: false };
}

export function mergeLine(line) {
  const tiles = line.filter(Boolean);
  const merged = [];
  let gained = 0;
  for (let i = 0; i < tiles.length; i += 1) {
    if (tiles[i] === tiles[i + 1]) {
      merged.push(tiles[i] * 2);
      gained += tiles[i] * 2;
      i += 1;
    } else {
      merged.push(tiles[i]);
    }
  }
  return { line: [...merged, ...Array(SIZE - merged.length).fill(0)], gained };
}

/** Cell indexes of each line, ordered from the edge tiles slide towards. */
function lines(direction) {
  return Array.from({ length: SIZE }, (_, i) => {
    const line = Array.from({ length: SIZE }, (_unused, j) =>
      direction === "left" || direction === "right" ? i * SIZE + j : j * SIZE + i
    );
    return direction === "right" || direction === "down" ? line.reverse() : line;
  });
}

function shift(cells, direction) {
  const next = [...cells];
  let gained = 0;
  for (const indexes of lines(direction)) {
    const result = mergeLine(indexes.map((index) => cells[index]));
    gained += result.gained;
    indexes.forEach((index, i) => {
      next[index] = result.line[i];
    });
  }
  return { cells: next, gained, moved: next.some((value, i) => value !== cells[i]) };
}

export function move(state, direction, random = Math.random) {
  const { cells, gained, moved } = shift(state.cells, direction);
  if (state.over || !moved) {
    return state;
  }
  const next = addTile(cells, random);
  const stuck = ["left", "right", "up", "down"].every((d) => !shift(next, d).moved);
  return { cells: next, score: state.score + gained, over: stuck };
}
