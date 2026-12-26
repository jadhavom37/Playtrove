import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Euler,
  Fog,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { between, smooth } from "../lib/progress";
import { coverTexture, plateTexture } from "./boxTextures";
import { createTrail } from "./trail";
import { LOGO_CELLS, LOGO_SPAN, PER_RING, RINGS, turnTo, wallAngle, wallDepth } from "./tunnel";

const COUNT = PER_RING * RINGS;
const COLORS = ["#c4502b", "#2f7f79", "#8a5a9e", "#a06f16", "#3f6fa8", "#a8435f"];
const BACKGROUND = 0x000000;
const FIELD_OF_VIEW = 50;
const WIDE_RADIUS = 3.4;
const NARROW_RADIUS = 2.7;

const TAP_PIXELS = 6;
const FRICTION = 1.4;
const DRIFT = 0.35;
// Scrolling: first the flight, then every box finds its place in the logo.
const FLIGHT = 26;
const GATHER_FROM = 0.42;
const GATHER_TO = 0.86;
const STAGGER = 0.14;
// The part of the screen's shorter side that the logo fills.
const LOGO_FILL = 0.62;
const LOGO_FILL_NARROW = 0.88;
const PICK_LAYER = 1;

/** Moves `value` towards `goal` equally fast on every screen. */
const ease = (value, goal, rate, seconds) => value + (goal - value) * (1 - Math.exp(-rate * seconds));
const mix = (from, to, amount) => from + (to - from) * amount;

/**
 * A tunnel of game boxes around the visitor. Dragging turns it, and the spot you
 * grab stays under the pointer. `show` brings chosen games out of the wall and
 * parks each on a page element; `setProgress` flies through and builds the logo.
 */
export function createTroveScene({ host, games, still, onHover, onOpen, onLost }) {
  const renderer = new WebGLRenderer({ antialias: true });
  const canvas = renderer.domElement;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(BACKGROUND);
  renderer.autoClear = false;
  host.append(canvas);

  const scene = new Scene();
  scene.fog = new Fog(BACKGROUND, 4, 9);
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60);
  const lamp = new DirectionalLight(0xffffff, 1.8);
  lamp.position.set(-1.5, 2.5, 4);
  const glow = new AmbientLight(0xffffff, 1.9);
  // Picked boxes are drawn last, on top of everything else.
  lamp.layers.enable(PICK_LAYER);
  glow.layers.enable(PICK_LAYER);
  scene.add(lamp, glow);

  let disposed = false;
  const geometry = new BoxGeometry(1, 1.5, 0.17);
  geometry.clearGroups();
  geometry.addGroup(0, 24, 0);
  geometry.addGroup(24, 6, 1);
  geometry.addGroup(30, 6, 0);

  const textures = new Map();
  /** Each picture is loaded once, however many boxes show it. */
  function textureOf(game) {
    if (!textures.has(game.id)) {
      const entry = { current: plateTexture(game, COLORS[game.id % COLORS.length]), waiting: [] };
      textures.set(game.id, entry);
      coverTexture(game).then(
        (texture) => {
          if (disposed) {
            texture.dispose();
            return;
          }
          entry.current.dispose();
          entry.current = texture;
          entry.waiting.forEach((apply) => apply());
          entry.waiting = [];
          wake();
        },
        () => {} // The plate with the title stays.
      );
    }
    return textures.get(game.id);
  }

  function makeBox(fog) {
    const side = new MeshStandardMaterial({ roughness: 0.6, fog });
    const front = new MeshStandardMaterial({ roughness: 0.55, fog });
    const mesh = new Mesh(geometry, [side, front]);
    scene.add(mesh);
    const box = { mesh, game: null };
    box.dress = (game) => {
      box.game = game;
      side.color = new Color(COLORS[game.id % COLORS.length]);
      const entry = textureOf(game);
      const apply = () => {
        if (box.game === game) {
          front.map = entry.current;
          front.needsUpdate = true;
        }
      };
      apply();
      entry.waiting.push(apply);
    };
    return box;
  }

  const wall = Array.from({ length: COUNT }, (_, index) => {
    const box = makeBox(true);
    box.dress(games[index % games.length]);
    box.mesh.userData.box = box;
    return Object.assign(box, { angle: wallAngle(index), lift: 0 });
  });
  const picks = [];

  const size = { width: 1, height: 1, focal: 1, radius: WIDE_RADIUS, logo: 1 };
  const tunnel = { angle: 0, speed: 0, travelled: 0, entered: still ? 1 : 0, dim: 0 };
  const lean = { x: 0, y: 0, goalX: 0, goalY: 0 };
  let progress = 0;
  let hovered = null;
  let drag = null;
  let visible = true;
  let frame = 0;
  let last = 0;

  /** A place on the page, as a point `depth` in front of the camera. */
  const toWorld = (x, y, depth) => ({
    x: ((x - size.width / 2) * depth) / size.focal,
    y: ((size.height / 2 - y) * depth) / size.focal,
  });

  const euler = new Euler();
  /** Boxes lean towards the middle of the tunnel, but always stay upright. */
  const leanAt = (angle, turn) =>
    turn.setFromEuler(euler.set(Math.sin(angle) * 0.45, -Math.cos(angle) * 0.55, 0));

  const wallTurn = new Quaternion();
  const logoTurn = new Quaternion();
  const logoSpot = new Vector3();
  function placeWall() {
    const logoDepth = (LOGO_SPAN * size.focal) / size.logo;
    const gathered = smooth(between(progress, GATHER_FROM, GATHER_TO));
    const turned = (1 - gathered) * 1.4;
    logoTurn.setFromEuler(euler.set(lean.y * 0.25, turned + lean.x * 0.35, 0));

    // The wall dims behind picked games, and lights up deeper during the flight.
    const flying = between(progress, 0.02, 0.15);
    const dim = tunnel.dim * (1 - flying);
    const near = mix(4, 2.2, dim);
    scene.fog.near = mix(near, logoDepth + 5, gathered);
    scene.fog.far = mix(mix(2, mix(9.2, 7.6, dim) + flying * 3, tunnel.entered), logoDepth + 24, gathered);

    const travelled = tunnel.travelled + between(progress, 0, GATHER_FROM) ** 1.6 * FLIGHT;
    wall.forEach((box, index) => {
      const { mesh, lift } = box;
      const angle = box.angle + tunnel.angle;
      const radius = size.radius - lift * 0.35;
      mesh.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, -wallDepth(index, travelled));
      box.depth = -mesh.position.z;
      leanAt(angle, mesh.quaternion);
      const cell = LOGO_CELLS[index];
      if (cell) {
        const from = GATHER_FROM + (index / LOGO_CELLS.length) * STAGGER;
        const amount = smooth(between(progress, from, from + GATHER_TO - GATHER_FROM - STAGGER));
        logoSpot.set(cell.x, cell.y, 0).applyQuaternion(logoTurn);
        logoSpot.y += (size.height * 0.05 * logoDepth) / size.focal;
        logoSpot.z -= logoDepth;
        mesh.position.lerp(logoSpot, amount);
        mesh.quaternion.slerp(logoTurn, amount);
      } else {
        const left = 1 - smooth(between(progress, GATHER_FROM, GATHER_FROM + 0.2));
        mesh.visible = left > 0;
        mesh.scale.setScalar(Math.max(0.001, left));
      }
    });
  }

  function placePicks() {
    const area = canvas.getBoundingClientRect();
    const away = 1 - smooth(between(progress, 0.01, 0.12));
    picks.forEach(({ mesh, amount, tilt, element }, index) => {
      const out = amount * away;
      mesh.visible = out > 0.01;
      if (!mesh.visible) {
        return;
      }
      const now = element.getBoundingClientRect();
      // Once a pick is dismissed its element is gone, so it leaves from where it was.
      const slot = now.width ? now : picks[index].slot;
      if (!slot) {
        mesh.visible = false;
        return;
      }
      picks[index].slot = slot;
      const depth = size.focal / slot.width;
      const goal = toWorld(
        slot.left - area.left + slot.width / 2,
        slot.top - area.top + slot.height / 2,
        depth
      );
      const start = wallAngle(index * 3) + 0.4;
      const arc = Math.sin(out * Math.PI) * 0.8;
      mesh.position.set(
        mix(Math.cos(start) * size.radius, goal.x, out),
        mix(Math.sin(start) * size.radius, goal.y, out) + arc,
        -mix(6, depth - tilt * 0.35, out)
      );
      mesh.rotation.set(tilt * -0.12, (1 - out) * Math.PI * 2 + tilt * -0.32, 0);
      mesh.scale.setScalar(between(out, 0, 0.25));
    });
  }

  function advance(seconds) {
    let moving = false;
    /** Glides `target[name]` to `goal`, and notes whether it still has to move. */
    const glide = (target, name, goal, rate) => {
      if (target[name] !== goal) {
        target[name] = still ? goal : ease(target[name], goal, rate, seconds);
        if (Math.abs(target[name] - goal) < 0.001) {
          target[name] = goal;
        }
        moving = true;
      }
    };

    if (!still) {
      if (!drag) {
        tunnel.angle += (tunnel.speed + 0.03) * seconds;
        tunnel.speed *= Math.exp(-FRICTION * seconds);
        if (progress < GATHER_FROM) {
          tunnel.travelled += DRIFT * seconds;
        }
      }
      glide(tunnel, "entered", 1, 1.8);
      glide(lean, "x", lean.goalX, 5);
      glide(lean, "y", lean.goalY, 5);
    }
    glide(tunnel, "dim", picks.some((pick) => pick.goal) ? 1 : 0, 4);
    wall.forEach((box) => glide(box, "lift", box === hovered && !drag ? 1 : 0, 10));
    picks.forEach((pick) => {
      if (pick.wait > 0) {
        pick.wait -= seconds;
        moving = true;
        return;
      }
      if (pick.next && pick.amount < 0.04) {
        pick.dress(pick.next.game);
        pick.element = pick.next.element;
        pick.next = null;
        pick.goal = 1;
      }
      glide(pick, "amount", pick.goal, pick.goal ? 5 : 14);
      glide(pick, "tilt", pick.element?.matches("a:hover *, a:focus-visible *") ? 1 : 0, 9);
    });
    return moving;
  }

  function tick(now) {
    frame = 0;
    const seconds = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    const moving = advance(seconds);
    placeWall();
    placePicks();
    renderer.clear();
    camera.layers.set(0);
    renderer.render(scene, camera);
    if (picks.some((pick) => pick.mesh.visible)) {
      renderer.clearDepth();
      camera.layers.set(PICK_LAYER);
      renderer.render(scene, camera);
    }
    if (moving || !still) {
      wake();
    } else {
      last = 0;
    }
  }

  function wake() {
    if (!frame && !disposed && visible) {
      frame = requestAnimationFrame(tick);
    }
  }

  const raycaster = new Raycaster();
  raycaster.far = 8;
  const pointer = new Vector2();
  function hitBox(event) {
    if (progress >= GATHER_FROM && progress < GATHER_TO) {
      return null;
    }
    const area = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - area.left) / area.width) * 2 - 1,
      1 - ((event.clientY - area.top) / area.height) * 2
    );
    raycaster.far = progress >= GATHER_TO ? 60 : 8;
    camera.layers.set(0);
    raycaster.setFromCamera(pointer, camera);
    const meshes = wall.filter(({ mesh }) => mesh.visible).map(({ mesh }) => mesh);
    return raycaster.intersectObjects(meshes)[0] ?? null;
  }

  function hover(box) {
    if (box !== hovered) {
      hovered = box;
      canvas.dataset.over = String(box !== null);
      onHover(box?.game ?? null);
      wake();
    }
  }

  function handleDown(event) {
    if (event.button !== 0 || drag) {
      return;
    }
    const hit = hitBox(event);
    const box = hit?.object.userData.box ?? null;
    const area = canvas.getBoundingClientRect();
    const depth = box ? -hit.point.z : 5;
    const at = toWorld(event.clientX - area.left, event.clientY - area.top, depth);
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      box,
      depth,
      at: Math.atan2(at.y, at.x),
      // Empty space turns around the middle, like the rest of the tunnel.
      offset: () => ({ x: 0, y: 0 }),
      trail: createTrail(),
    };
    if (box && progress < GATHER_FROM) {
      // Remember exactly which spot of the box was grabbed.
      const spot = hit.object.worldToLocal(hit.point.clone());
      const moved = new Vector3();
      drag.at = box.angle + tunnel.angle;
      drag.offset = (angle) => moved.copy(spot).applyQuaternion(leanAt(angle, wallTurn));
    }
    tunnel.speed = 0;
    drag.trail.add(event.timeStamp, tunnel.angle);
    canvas.setPointerCapture(event.pointerId);
    canvas.dataset.dragging = "true";
  }

  function handleMove(event) {
    const area = canvas.getBoundingClientRect();
    if (event.pointerType === "mouse") {
      lean.goalX = ((event.clientX - area.left) / area.width) * 2 - 1;
      lean.goalY = ((event.clientY - area.top) / area.height) * 2 - 1;
    }
    if (!drag) {
      if (event.pointerType === "mouse") {
        hover(hitBox(event)?.object.userData.box ?? null);
      }
      return;
    }
    if (event.pointerId !== drag.id) {
      return;
    }
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > TAP_PIXELS) {
      drag.moved = true;
    }
    const at = toWorld(event.clientX - area.left, event.clientY - area.top, drag.depth);
    const next = turnTo(at, drag.offset, drag.at);
    tunnel.angle += next - drag.at;
    drag.at = next;
    drag.trail.add(event.timeStamp, tunnel.angle);
    wake();
  }

  function handleUp(event) {
    if (!drag || event.pointerId !== drag.id) {
      return;
    }
    const { moved, box, trail } = drag;
    drag = null;
    delete canvas.dataset.dragging;
    if (!moved && event.type === "pointerup") {
      if (box) {
        onOpen(box.game);
      }
    } else if (!still) {
      const [speed] = trail.speed(event.timeStamp);
      tunnel.speed = Math.max(-6, Math.min(6, speed));
    }
    wake();
  }

  const handleLeave = () => hover(null);
  function handleLost(event) {
    event.preventDefault();
    onLost();
  }

  canvas.style.touchAction = "pan-y";
  canvas.addEventListener("pointerdown", handleDown);
  canvas.addEventListener("pointermove", handleMove);
  canvas.addEventListener("pointerup", handleUp);
  canvas.addEventListener("pointercancel", handleUp);
  canvas.addEventListener("pointerleave", handleLeave);
  canvas.addEventListener("webglcontextlost", handleLost);

  const resize = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = host;
    if (width && height) {
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      const focal = height / (2 * Math.tan((FIELD_OF_VIEW * Math.PI) / 360));
      const narrow = width < height;
      Object.assign(size, {
        width,
        height,
        focal,
        radius: narrow ? NARROW_RADIUS : WIDE_RADIUS,
        logo: narrow ? width * LOGO_FILL_NARROW : Math.min(width, height * 0.95) * LOGO_FILL,
      });
      wake();
    }
  });
  resize.observe(host);
  // Nothing runs while the tunnel is off the screen.
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    wake();
  });
  watch.observe(host);

  return {
    wake,
    setProgress(value) {
      progress = value;
      wake();
    },
    /** Brings out `items`, a list of { game, element }, and sends back older ones. */
    show(items) {
      while (picks.length < items.length) {
        const box = makeBox(false);
        box.mesh.layers.set(PICK_LAYER);
        box.mesh.visible = false;
        picks.push(Object.assign(box, { amount: 0, goal: 0, tilt: 0, wait: 0, next: null, element: null, slot: null }));
      }
      picks.forEach((pick, index) => {
        pick.next = items[index] ?? null;
        pick.goal = 0;
        pick.wait = still ? 0 : index * 0.07;
      });
      wake();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      canvas.removeEventListener("webglcontextlost", handleLost);
      geometry.dispose();
      [...wall, ...picks].forEach(({ mesh }) => mesh.material.forEach((material) => material.dispose()));
      textures.forEach(({ current }) => current.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
