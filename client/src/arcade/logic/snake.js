export const SIZE = 17;

export const DIRECTIONS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

function placeFood(body, random) {
  const free = [];
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (!body.some(([bx, by]) => bx === x && by === y)) {
        free.push([x, y]);
      }
    }
  }
  return free.length ? free[Math.floor(random() * free.length)] : null;
}

export function createGame(random = Math.random) {
  const body = [
    [5, 8],
    [4, 8],
    [3, 8],
  ];
  return { body, direction: "right", queue: [], food: placeFood(body, random), score: 0, over: false };
}

/** Queues a turn, so two quick presses inside one step both count. */
export function turn(state, direction) {
  const last = state.queue.at(-1) ?? state.direction;
  const [dx, dy] = DIRECTIONS[direction];
  const [lx, ly] = DIRECTIONS[last];
  const reverses = dx === -lx && dy === -ly;
  if (direction === last || reverses || state.queue.length >= 2) {
    return state;
  }
  return { ...state, queue: [...state.queue, direction] };
}

export function step(state, random = Math.random) {
  if (state.over) {
    return state;
  }
  const direction = state.queue[0] ?? state.direction;
  const [dx, dy] = DIRECTIONS[direction];
  const head = [state.body[0][0] + dx, state.body[0][1] + dy];
  const ate = state.food && head[0] === state.food[0] && head[1] === state.food[1];
  // The tail moves away this step unless the snake just grew.
  const rest = ate ? state.body : state.body.slice(0, -1);

  const hitWall = head.some((value) => value < 0 || value >= SIZE);
  if (hitWall || rest.some(([x, y]) => x === head[0] && y === head[1])) {
    return { ...state, over: true };
  }
  const body = [head, ...rest];
  const food = ate ? placeFood(body, random) : state.food;
  return {
    body,
    direction,
    queue: state.queue.slice(1),
    food,
    score: state.score + (ate ? 1 : 0),
    over: food === null,
  };
}
