import { useEffect, useState } from "react";

const LIFETIME_MS = 350;

/** A small mark where the mouse was clicked, to go with the crosshair cursor. */
function HitMarker() {
  const [hit, setHit] = useState(null);

  useEffect(() => {
    function handlePointerDown(event) {
      if (event.pointerType === "mouse" && event.button === 0) {
        const target = event.target.closest?.("a, button, select, label, [role='button']");
        setHit({ id: event.timeStamp, x: event.clientX, y: event.clientY, target: Boolean(target) });
      }
    }
    window.addEventListener("pointerdown", handlePointerDown);
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  useEffect(() => {
    if (!hit) {
      return undefined;
    }
    const timer = setTimeout(() => setHit(null), LIFETIME_MS);
    return () => clearTimeout(timer);
  }, [hit]);

  if (!hit) {
    return null;
  }
  return (
    <svg
      key={hit.id}
      className="hitMarker"
      data-target={hit.target}
      style={{ left: hit.x, top: hit.y }}
      viewBox="-20 -20 40 40"
      aria-hidden="true"
    >
      <path d="M-16-16-8-8M16-16 8-8M-16 16-8 8M16 16 8 8" />
    </svg>
  );
}

export default HitMarker;
