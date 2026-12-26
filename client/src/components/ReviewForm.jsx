import { useRef, useState } from "react";
import { readStored, removeStored, writeStored } from "../lib/storage";
import styles from "./ReviewForm.module.css";

const RATINGS = Array.from({ length: 10 }, (_, index) => index + 1);

function readDraft(key) {
  try {
    const { rating, text } = JSON.parse(readStored(key));
    return { rating: RATINGS.includes(rating) ? rating : 0, text: String(text) };
  } catch {
    return null;
  }
}

/**
 * Writes a new review, or edits `review` when one is given. With a `draftKey`,
 * unfinished text is still there after leaving the page.
 */
function ReviewForm({ review, draftKey, onSubmit, onCancel }) {
  const [draft] = useState(() => (draftKey ? readDraft(draftKey) : null));
  const [rating, setRating] = useState(review?.rating ?? draft?.rating ?? 0);
  const [text, setText] = useState(review?.review_text ?? draft?.text ?? "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const form = useRef(null);

  function change(next) {
    const value = { rating, text, ...next };
    setRating(value.rating);
    setText(value.text);
    setError("");
    if (draftKey) {
      writeStored(draftKey, JSON.stringify(value));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) {
      return;
    }
    if (!rating || !text.trim()) {
      setError(rating ? "Write a few words about the game." : "Pick a rating from 1 to 10.");
      form.current.querySelector(rating ? "textarea" : "input").focus();
      return;
    }

    setError("");
    setLoading(true);
    try {
      await onSubmit({ rating, review_text: text.trim() });
      if (draftKey) {
        removeStored(draftKey);
      }
    } catch (submitError) {
      setError(submitError.message);
      setLoading(false);
    }
  }

  return (
    <form ref={form} onSubmit={handleSubmit} className={styles.form}>
      <h3>{review ? "Edit your review" : "Write a review"}</h3>
      <fieldset className={styles.rating}>
        <legend>Your rating{rating ? `: ${rating} out of 10` : ""}</legend>
        <div className={styles.scale}>
          {RATINGS.map((value) => (
            <label key={value} data-filled={value <= rating}>
              <input
                type="radio"
                name="rating"
                className="srOnly"
                value={value}
                checked={value === rating}
                onChange={() => change({ rating: value })}
              />
              {value}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={styles.text}>
        Your review
        <textarea
          className="field"
          rows="4"
          maxLength={4000}
          value={text}
          onChange={(event) => change({ text: event.target.value })}
        />
      </label>
      {error ? (
        <p className="errorText" role="alert">
          {error}
        </p>
      ) : null}
      <div className={styles.actions}>
        <button type="submit" className="btn btnPrimary" aria-disabled={loading}>
          {loading ? "Saving…" : review ? "Save changes" : "Post review"}
        </button>
        {onCancel ? (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}

export default ReviewForm;
