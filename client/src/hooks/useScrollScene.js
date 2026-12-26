import { useEffect, useRef } from "react";

const GLIDE = 12;

/**
 * Calls `draw(progress)` as the page scrolls through a tall element whose first
 * child is pinned: 0 when the pin takes hold, 1 when it lets go. The value glides
 * after the scroll position, because a mouse wheel moves in jumps.
 */
export function useScrollScene(scene, draw, enabled) {
  const latest = useRef(draw);
  useEffect(() => {
    latest.current = draw;
  });

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    let shown = null;
    let frame = 0;
    let last = 0;

    function goal() {
      const area = scene.current.getBoundingClientRect();
      const pin = scene.current.firstElementChild;
      const top = parseFloat(getComputedStyle(pin).top) || 0;
      const length = area.height - pin.offsetHeight;
      return length > 0 ? Math.min(1, Math.max(0, (top - area.top) / length)) : 1;
    }

    function tick(now) {
      frame = 0;
      const target = goal();
      const seconds = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      shown = shown === null ? target : shown + (target - shown) * (1 - Math.exp(-GLIDE * seconds));
      if (Math.abs(target - shown) < 0.0005) {
        shown = target;
      }
      latest.current(shown);
      if (shown === target) {
        last = 0;
      } else {
        frame = requestAnimationFrame(tick);
      }
    }

    function wake() {
      if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    }

    // Drawn at once, so the first picture is already right.
    shown = goal();
    latest.current(shown);
    window.addEventListener("scroll", wake, { passive: true });
    const resize = new ResizeObserver(() => {
      latest.current(shown);
      wake();
    });
    resize.observe(scene.current.firstElementChild);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      resize.disconnect();
    };
  }, [scene, enabled]);
}
