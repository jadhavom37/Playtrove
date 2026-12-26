import { useEffect, useRef, useState } from "react";
import { thumbnail } from "../lib/images";
import Icon from "./Icon";
import styles from "./Screenshots.module.css";

function Screenshots({ game }) {
  const [open, setOpen] = useState(null);
  const dialog = useRef(null);
  const shots = game.screenshots;
  const isOpen = open !== null;

  useEffect(() => {
    if (isOpen && !dialog.current.open) {
      dialog.current.showModal();
    }
  }, [isOpen]);

  if (!shots.length) {
    return null;
  }

  const step = (by) => setOpen((current) => (current + by + shots.length) % shots.length);

  function handleKeyDown(event) {
    if (event.key === "ArrowRight") {
      step(1);
    } else if (event.key === "ArrowLeft") {
      step(-1);
    }
  }

  return (
    <section>
      <h2>Screenshots</h2>
      <div className={styles.grid}>
        {shots.map((url, index) => (
          <button
            key={url}
            type="button"
            onClick={() => setOpen(index)}
            aria-label={`Enlarge screenshot ${index + 1} of ${shots.length}`}
          >
            <img src={index === 0 ? url : thumbnail(url)} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className={styles.viewer}
        aria-label={`${game.title} screenshots`}
        onClose={() => setOpen(null)}
        onKeyDown={handleKeyDown}
        onClick={(event) => event.target === dialog.current && dialog.current.close()}
      >
        {isOpen ? (
          <>
            <img src={shots[open]} alt={`${game.title}, screenshot ${open + 1} of ${shots.length}`} />
            <div className={styles.bar}>
              <button type="button" className="btn" onClick={() => step(-1)} aria-label="Previous" data-tip="Previous" data-tip-side="top">
                <Icon name="left" />
              </button>
              <span>
                {open + 1} of {shots.length}
              </span>
              <button type="button" className="btn" onClick={() => step(1)} aria-label="Next" data-tip="Next" data-tip-side="top">
                <Icon name="right" />
              </button>
              <button type="button" className="btn" onClick={() => dialog.current.close()}>
                <Icon name="close" />
                Close
              </button>
            </div>
          </>
        ) : null}
      </dialog>
    </section>
  );
}

export default Screenshots;
