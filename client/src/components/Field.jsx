import { useCallback, useId, useRef, useState } from "react";
import { fieldProblem } from "../lib/formCheck";
import styles from "./Field.module.css";

/**
 * A labelled input that says what's wrong once someone leaves it, and stops as
 * soon as they type. Its form needs `noValidate` and `checkForm` on submit.
 */
function Field({ label, hint, onChange, ...input }) {
  const [problem, setProblem] = useState("");
  const element = useRef(null);
  const noteId = useId();
  const name = label.toLowerCase().replace(/^your /, "");

  // The browser asks each field for this, so it always matches what's typed.
  const update = useCallback(() => {
    const text = fieldProblem(element.current, name);
    element.current.setCustomValidity(text);
    return text;
  }, [name]);

  const attach = useCallback(
    (node) => {
      element.current = node;
      if (node) {
        update();
      }
    },
    [update]
  );

  function handleBlur(event) {
    // Showing a message now would move the link or button being clicked.
    if (!event.relatedTarget?.closest("a, button")) {
      setProblem(update());
    }
  }

  return (
    <label className={styles.field}>
      {label}
      <input
        {...input}
        ref={attach}
        className="field"
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem || hint ? noteId : undefined}
        onBlur={handleBlur}
        onChange={(event) => {
          setProblem("");
          update();
          onChange?.(event);
        }}
        onInvalid={(event) => {
          event.preventDefault();
          setProblem(update());
        }}
      />
      {problem || hint ? (
        <small id={noteId} className={problem ? "errorText" : undefined}>
          {problem || hint}
        </small>
      ) : null}
    </label>
  );
}

export default Field;
