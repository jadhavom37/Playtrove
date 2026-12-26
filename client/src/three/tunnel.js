/** The shapes the boxes make, and the maths behind turning them by hand. */

export const PER_RING = 8;
export const RINGS = 7;
export const RING_GAP = 1.6;
export const NEAREST = 1.5;
const LENGTH = RINGS * RING_GAP;

/** Where box `index` belongs on the tunnel wall, before it's turned. */
export const wallAngle = (index) => {
  const ring = Math.floor(index / PER_RING);
  return ((index % PER_RING) + (ring % 2) / 2) * ((Math.PI * 2) / PER_RING);
};

/** How far away box `index` is. Boxes that pass you start again at the far end. */
export function wallDepth(index, travelled) {
  const start = Math.floor(index / PER_RING) * RING_GAP - travelled;
  return NEAREST + (((start % LENGTH) + LENGTH) % LENGTH);
}

const CELL_WIDTH = 1.05;
const CELL_HEIGHT = CELL_WIDTH * 1.5;
const ARM = CELL_WIDTH * 3;
export const LOGO_SPAN = ARM * 3;

/** Playtrove's plus: five squares, each three boxes wide and two high. */
export const LOGO_CELLS = [[0, 0], [-1, 0], [1, 0], [0, 1], [0, -1]].flatMap(([armX, armY]) =>
  [0.5, -0.5].flatMap((row) =>
    [-1, 0, 1].map((column) => ({
      x: armX * ARM + column * CELL_WIDTH,
      y: armY * ARM + row * CELL_HEIGHT,
    }))
  )
);

/**
 * How far to turn the tunnel so the grabbed spot sits under the pointer again.
 * `offset(angle)` is that spot measured from its box's place on the wall, which
 * changes a little as the box leans.
 */
export function turnTo(pointer, offset, from) {
  let angle = from;
  for (let i = 0; i < 6; i += 1) {
    const spot = offset(angle);
    const exact = Math.atan2(pointer.y - spot.y, pointer.x - spot.x);
    // The short way round, so a full turn never jumps back.
    angle += Math.atan2(Math.sin(exact - angle), Math.cos(exact - angle));
  }
  return angle;
}
