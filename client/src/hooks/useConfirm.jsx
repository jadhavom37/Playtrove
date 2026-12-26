import { useCallback, useEffect, useId, useRef, useState } from "react";
import styles from "./useConfirm.module.css";

const YES = "yes";

/**
 * Asks before something is deleted. Returns `[ask, dialog]`: put `dialog` on the
 * page, and `await ask({ title, text, action })` for true or false.
 */
export function useConfirm() {
  const [question, setQuestion] = useState(null);
  const dialog = useRef(null);
  const titleId = useId();
  const textId = useId();

  const ask = useCallback(
    (details) => new Promise((resolve) => setQuestion({ ...details, resolve })),
    []
  );

  useEffect(() => {
    if (question) {
      dialog.current.returnValue = "";
      dialog.current.showModal();
    }
  }, [question]);

  function handleClose() {
    question.resolve(dialog.current.returnValue === YES);
    setQuestion(null);
  }

  const element = question ? (
    <dialog
      ref={dialog}
      className={styles.dialog}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={textId}
      onClose={handleClose}
    >
      <h2 id={titleId}>{question.title}</h2>
      <p id={textId}>{question.text}</p>
      <div className={styles.actions}>
        {/* First, so the keyboard starts on the safe choice. */}
        <button type="button" className="btn" onClick={() => dialog.current.close()}>
          Cancel
        </button>
        <button
          type="button"
          className={`btn ${styles.danger}`}
          onClick={() => dialog.current.close(YES)}
        >
          {question.action}
        </button>
      </div>
    </dialog>
  ) : null;

  return [ask, element];
}
