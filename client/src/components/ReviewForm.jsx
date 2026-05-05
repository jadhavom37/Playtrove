import { useState } from "react";
import styles from "./ReviewForm.module.css";

function ReviewForm({ displayName, onSubmit }) {
  const [form, setForm] = useState({
    rating: "",
    review_text: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.rating || !form.review_text.trim()) {
      setError("Please add a rating and your review text.");
      return;
    }

    setLoading(true);
    try {
      await onSubmit({
        rating: Number(form.rating),
        review_text: form.review_text.trim(),
      });
      setForm({ rating: "", review_text: "" });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className={styles.wrapper}>
      <h3>Write a Review</h3>
      <p className={styles.hint}>
        Posting as <strong>{displayName}</strong>
      </p>
      <form onSubmit={handleSubmit} className={styles.form}>
        <input
          type="number"
          min="1"
          max="10"
          placeholder="Rating (1-10)"
          value={form.rating}
          onChange={(event) => setForm({ ...form, rating: event.target.value })}
        />
        <textarea
          rows="4"
          placeholder="Share your thoughts..."
          value={form.review_text}
          onChange={(event) => setForm({ ...form, review_text: event.target.value })}
        />
        {error && <p className={styles.error}>{error}</p>}
        <button type="submit" disabled={loading}>
          {loading ? "Submitting..." : "Submit Review"}
        </button>
      </form>
    </section>
  );
}

export default ReviewForm;
