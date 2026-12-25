import assert from "node:assert/strict";
import { test } from "node:test";
import * as four from "../src/arcade/logic/fourInARow.js";
import * as tiles from "../src/arcade/logic/game2048.js";
import * as mines from "../src/arcade/logic/minesweeper.js";
import * as snake from "../src/arcade/logic/snake.js";
import { LADDERS, SNAKES } from "../src/arcade/logic/snakesAndLadders.js";
import { chooseCell, winningLine } from "../src/arcade/logic/ticTacToe.js";
import { PRIVACY } from "../src/content/privacy.js";
import { addResult, loadStats } from "../src/lib/guessStats.js";

globalThis.localStorage ??= { getItem: () => null, setItem: () => {} };

test("the tic-tac-toe computer never loses", () => {
  function play(cells) {
    for (let index = 0; index < 9; index += 1) {
      if (cells[index]) {
        continue;
      }
      let next = cells.with(index, "X");
      assert.equal(winningLine(next), null, "X won");
      if (next.every(Boolean)) {
        continue;
      }
      next = next.with(chooseCell(next, "O", () => 0), "O");
      if (!winningLine(next) && !next.every(Boolean)) {
        play(next);
      }
    }
  }
  play(Array(9).fill(null));
});

test("the Four in a Row computer wins or blocks when it can", () => {
  const bottom = (four.ROWS - 1) * four.COLUMNS;
  const threeOf = (player) =>
    four.createBoard().map((value, index) => (index >= bottom && index < bottom + 3 ? player : value));
  assert.equal(four.chooseColumn(threeOf(2), 2), 3);
  assert.equal(four.chooseColumn(threeOf(1), 2), 3);
});

test("2048 merges each tile once", () => {
  assert.deepEqual(tiles.mergeLine([2, 2, 2, 2]), { line: [4, 4, 0, 0], gained: 8 });
  assert.deepEqual(tiles.mergeLine([4, 2, 2, 0]), { line: [4, 4, 0, 0], gained: 4 });
});

test("the first Minesweeper square is never a mine", () => {
  for (let index = 0; index < mines.SIZE * mines.SIZE; index += 1) {
    const state = mines.reveal(mines.createGame(), index);
    assert.equal(state.mines.has(index), false);
    assert.equal(state.mines.size, mines.MINES);
  }
});

test("the snake can't turn back on itself, and dies at the wall", () => {
  const start = snake.createGame(() => 0);
  assert.equal(start.direction, "right");
  assert.equal(snake.turn(start, "left"), start);
  assert.deepEqual(snake.turn(start, "up").queue, ["up"]);
  let state = start;
  for (let i = 0; i < snake.SIZE; i += 1) {
    state = snake.step(state, () => 0);
  }
  assert.equal(state.over, true);
});

test("ladders go up and snakes go down", () => {
  assert.ok(Object.entries(LADDERS).every(([from, to]) => to > Number(from)));
  assert.ok(Object.entries(SNAKES).every(([from, to]) => to < Number(from)));
});

test("guessing streaks grow by day and end after a miss", () => {
  const one = addResult(loadStats(), "2026-03-01", true);
  const two = addResult(one, "2026-03-02", true);
  assert.equal(two.streak, 2);
  assert.equal(addResult(two, "2026-03-03", false).streak, 0);
});

test("every privacy section has text", () => {
  assert.ok(PRIVACY.every(({ title, text }) => title && text.length));
});
