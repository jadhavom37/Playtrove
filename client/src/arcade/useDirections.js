import { useEffect, useRef } from "react";

const KEYS = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};
const MIN_SWIPE = 24;

/** Arrow keys and WASD anywhere on the page, plus swipes on the returned props. */
export function useDirections(onDirection) {
  const handler = useRef(onDirection);
  const start = useRef(null);

  useEffect(() => {
    handler.current = onDirection;
  });

  useEffect(() => {
    function handleKey(event) {
      const typing = event.target.closest?.("input, select, textarea");
      const direction = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (direction && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        handler.current(direction);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  return {
    style: { touchAction: "none" },
    onPointerDown: (event) => {
      start.current = [event.clientX, event.clientY];
    },
    onPointerUp: (event) => {
      if (!start.current) {
        return;
      }
      const dx = event.clientX - start.current[0];
      const dy = event.clientY - start.current[1];
      start.current = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) >= MIN_SWIPE) {
        const horizontal = Math.abs(dx) > Math.abs(dy);
        handler.current(horizontal ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
      }
    },
  };
}
