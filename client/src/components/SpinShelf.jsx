import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Cover from "./Cover";
import Icon from "./Icon";
import styles from "./SpinShelf.module.css";

const DEGREES_PER_PIXEL = 0.28;
const TAP_DISTANCE = 6;
const ENTRANCE_TURNS = 1;
// How quickly a thrown shelf slows down, and how firmly it settles on a game.
const FRICTION = 3.2;
const PULL = 7;
const SETTLE_SPEED = 45;
const MAX_THROW = 520;

const SPINES = ["#c4502b", "#2f7f79", "#8a5a9e", "#a06f16", "#3f6fa8", "#a8435f"];

const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Game boxes standing in a ring, in CSS 3D. Drag or throw it to spin, click a box
 * to bring it forward, click again to turn it over. The boxes are decoration for
 * assistive technology; the buttons and text below them do the same job.
 */
function SpinShelf({ games }) {
  const step = 360 / games.length;
  const [front, setFront] = useState(0);
  const [turned, setTurned] = useState(false);
  const [dragging, setDragging] = useState(false);
  const stage = useRef(null);
  const ring = useRef(null);
  // Changes every frame, so it lives outside React's state.
  const motion = useRef({ angle: 0, speed: 0, target: 0, frame: 0, drag: null }).current;

  const place = useCallback(() => {
    ring.current.style.setProperty("--angle", `${motion.angle}deg`);
    [...ring.current.children].forEach((slot, index) => {
      // 1 when the box faces the viewer, -1 at the far side.
      const facing = Math.cos(((index * step + motion.angle) * Math.PI) / 180);
      slot.style.setProperty("--shade", String(Math.min(0.8, (1 - facing) * 0.62)));
    });
    const index = Math.round(-motion.angle / step);
    setFront(((index % games.length) + games.length) % games.length);
  }, [games.length, motion, step]);

  const run = useCallback(() => {
    cancelAnimationFrame(motion.frame);
    if (prefersStill()) {
      motion.angle = motion.target ?? Math.round(motion.angle / step) * step;
      motion.speed = 0;
      place();
      return;
    }
    let last = performance.now();
    const tick = (now) => {
      const seconds = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (motion.target === null) {
        motion.angle += motion.speed * seconds;
        motion.speed *= Math.exp(-FRICTION * seconds);
        if (Math.abs(motion.speed) < SETTLE_SPEED) {
          motion.target = Math.round((motion.angle + motion.speed * 0.15) / step) * step;
        }
      } else {
        motion.angle += (motion.target - motion.angle) * (1 - Math.exp(-PULL * seconds));
        if (Math.abs(motion.target - motion.angle) < 0.05) {
          motion.angle = motion.target;
          place();
          return;
        }
      }
      place();
      motion.frame = requestAnimationFrame(tick);
    };
    motion.frame = requestAnimationFrame(tick);
  }, [motion, place, step]);

  // Spins into place the first time it is seen.
  useEffect(() => {
    if (!prefersStill()) {
      motion.angle = -360 * ENTRANCE_TURNS;
    }
    place();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          if (!motion.drag) {
            run();
          }
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(stage.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(motion.frame);
    };
  }, [motion, place, run]);

  /** Turns the ring the short way round until `index` is at the front. */
  function bring(index) {
    const from = motion.target ?? motion.angle;
    const turns = Math.round((from + index * step) / 360);
    motion.target = turns * 360 - index * step;
    setTurned(false);
    run();
  }

  function move(by) {
    motion.target = Math.round((motion.target ?? motion.angle) / step) * step - by * step;
    setTurned(false);
    run();
  }

  function handleDown(event) {
    if (event.button !== 0) {
      return;
    }
    cancelAnimationFrame(motion.frame);
    motion.drag = {
      x: event.clientX,
      startX: event.clientX,
      time: event.timeStamp,
      slot: event.target.closest("[data-index]"),
    };
    motion.speed = 0;
    motion.target = null;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleMove(event) {
    if (event.pointerType === "mouse") {
      const box = event.currentTarget.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      stage.current.style.setProperty("--lean-x", `${(-y * 10).toFixed(2)}deg`);
      stage.current.style.setProperty("--lean-y", `${(x * 8).toFixed(2)}deg`);
    }
    const { drag } = motion;
    if (!drag) {
      return;
    }
    if (!drag.moved && Math.abs(event.clientX - drag.startX) > TAP_DISTANCE) {
      drag.moved = true;
      setDragging(true);
      setTurned(false);
    }
    const change = (event.clientX - drag.x) * DEGREES_PER_PIXEL;
    const seconds = Math.max(0.004, (event.timeStamp - drag.time) / 1000);
    motion.angle += change;
    motion.speed = motion.speed * 0.6 + (change / seconds) * 0.4;
    drag.x = event.clientX;
    drag.time = event.timeStamp;
    place();
  }

  function handleUp(event) {
    const { drag } = motion;
    if (!drag) {
      return;
    }
    motion.drag = null;
    setDragging(false);
    if (drag.moved) {
      // Held still before letting go: no throw.
      if (event.timeStamp - drag.time > 80) {
        motion.speed = 0;
      }
      motion.speed = Math.max(-MAX_THROW, Math.min(MAX_THROW, motion.speed));
      run();
      return;
    }
    const index = drag.slot ? Number(drag.slot.dataset.index) : front;
    if (event.type === "pointerup" && drag.slot && index === front) {
      motion.target = Math.round(motion.angle / step) * step;
      setTurned((value) => !value);
      run();
    } else {
      bring(index);
    }
  }

  function handleLeave() {
    stage.current.style.setProperty("--lean-x", "0deg");
    stage.current.style.setProperty("--lean-y", "0deg");
  }

  const game = games[front];
  return (
    <section aria-labelledby="spin-title" className={styles.shelf}>
      <h2 id="spin-title">Spin the shelf</h2>
      <p className={styles.hint}>
        Ten random games. Drag to spin them, and click the one in front to turn it over.
      </p>
      <div
        ref={stage}
        className={styles.stage}
        data-dragging={dragging}
        aria-hidden="true"
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        onPointerLeave={handleLeave}
        onDragStart={(event) => event.preventDefault()}
      >
        <div className={styles.lean}>
          <div
            ref={ring}
            className={styles.ring}
            style={{ "--spread": (0.62 / Math.tan(Math.PI / games.length)).toFixed(3) }}
          >
            {games.map((item, index) => (
              <div
                key={item.id}
                className={styles.slot}
                data-index={index}
                style={{ "--at": `${index * step}deg`, "--spine": SPINES[index % SPINES.length] }}
              >
                <div className={styles.box} data-turned={turned && index === front}>
                  <div className={`${styles.face} ${styles.cover}`}>
                    <Cover game={item} />
                  </div>
                  <div className={`${styles.face} ${styles.back}`}>
                    <strong>{item.title}</strong>
                    <span>{item.description}</span>
                    <small>
                      {item.genre}, {item.release_year}
                      {item.critic_score ? `, critics ${item.critic_score}` : ""}
                    </small>
                  </div>
                  <div className={`${styles.face} ${styles.spineLeft}`}>{item.title}</div>
                  <div className={`${styles.face} ${styles.spineRight}`}>{item.title}</div>
                  <div className={`${styles.face} ${styles.top}`} />
                  <div className={`${styles.face} ${styles.bottom}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={styles.controls}>
        <button type="button" className="btn" aria-label="Previous game" onClick={() => move(-1)}>
          <Icon name="left" />
        </button>
        <div className={styles.current} aria-live="polite">
          <h3>
            <Link to={`/games/${game.id}`}>{game.title}</Link>
          </h3>
          <p>
            {game.genre}, {game.release_year}
          </p>
          {turned ? <p className="srOnly">{game.description}</p> : null}
        </div>
        <button type="button" className="btn" aria-label="Next game" onClick={() => move(1)}>
          <Icon name="right" />
        </button>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className="btn"
          aria-pressed={turned}
          onClick={() => setTurned((value) => !value)}
        >
          Turn it over
        </button>
        <Link className="btn btnPrimary" to={`/games/${game.id}`}>
          See this game
        </Link>
      </div>
    </section>
  );
}

export default SpinShelf;
