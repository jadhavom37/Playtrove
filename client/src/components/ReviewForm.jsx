import { useState } from "react";
import styles from "./ReviewForm.module.css";

const RATINGS = Array.from({ length: 10 }, (_, index) => index + 1);

/** Writes a new review, or edits `review` when one is given. */
function ReviewForm({ review, onSubmit, onCancel }) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [text, setText] = useState(review?.review_text ?? "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!rating || !text.trim()) {
      setError("Pick a rating and write a few words.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      await onSubmit({ rating, review_text: text.trim() });
    } catch (submitError) {
      setError(submitError.message);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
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
                onChange={() => setRating(value)}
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
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      {error ? (
        <p className="errorText" role="alert">
          {error}
        </p>
      ) : null}
      <div className={styles.actions}>
        <button type="submit" className="btn btnPrimary" disabled={loading}>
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
