import assert from "node:assert/strict";
import { test } from "node:test";
import { LOGO_CELLS, NEAREST, turnTo, wallDepth } from "../src/three/tunnel.js";
import { createTrail } from "../src/three/trail.js";

test("the grabbed spot stays under the pointer, all the way round", () => {
  const offset = (angle) => ({ x: 0.3 * Math.cos(angle * 0.2), y: -0.4 });
  let angle = 0;
  for (let turned = 0; turned <= Math.PI * 4; turned += 0.1) {
    const spot = offset(turned);
    const pointer = { x: 3.4 * Math.cos(turned) + spot.x, y: 3.4 * Math.sin(turned) + spot.y };
    angle = turnTo(pointer, offset, angle);
    assert.ok(Math.abs(angle - turned) < 1e-3, `off at ${turned}: ${angle}`);
  }
});

test("boxes never run out, however far you fly", () => {
  for (const travelled of [0, 3.3, 500, -40]) {
    const depths = Array.from({ length: 56 }, (_, index) => wallDepth(index, travelled));
    assert.ok(Math.min(...depths) >= NEAREST && Math.max(...depths) < NEAREST + 11.2);
  }
});

test("the logo is a plus of 30 boxes that don't overlap", () => {
  assert.equal(LOGO_CELLS.length, 30);
  LOGO_CELLS.forEach((a, index) =>
    LOGO_CELLS.slice(index + 1).forEach((b) =>
      assert.ok(Math.abs(a.x - b.x) > 1 || Math.abs(a.y - b.y) > 1.5)
    )
  );
});

test("letting go after a pause doesn't throw", () => {
  const trail = createTrail();
  trail.add(0, 0);
  trail.add(50, 1);
  assert.equal(trail.speed(50)[0], 20);
  assert.equal(trail.speed(500)[0], 0);
});
