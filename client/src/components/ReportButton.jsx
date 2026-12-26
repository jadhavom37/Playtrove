import { useState } from "react";
import { reportReview } from "../api";
import styles from "./ReviewList.module.css";

const REASONS = [
  ["spam", "Spam or advertising"],
  ["abuse", "Hateful or abusive"],
  ["spoiler", "Spoils the story"],
  ["other", "Something else"],
];

function ReportButton({ review }) {
  const [phase, setPhase] = useState("idle");
  const [reason, setReason] = useState("spam");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try {
      await reportReview(review.id, reason);
      setPhase("sent");
    } catch (reportError) {
      setError(reportError.message);
    }
  }

  if (phase === "sent") {
    return (
      <p className={styles.sent} role="status">
        Thanks. A moderator will check this review.
      </p>
    );
  }
  if (phase === "idle") {
    return (
      <button type="button" className={styles.report} onClick={() => setPhase("open")}>
        Report<span className="srOnly"> the review by {review.username}</span>
      </button>
    );
  }
  return (
    <form className={styles.reportForm} onSubmit={handleSubmit}>
      <label htmlFor={`report-${review.id}`}>What's wrong with this review?</label>
      <select
        id={`report-${review.id}`}
        className="field"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      >
        {REASONS.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <button type="submit" className="btn">
        Send report
      </button>
      <button type="button" className="btn" onClick={() => setPhase("idle")}>
        Cancel
      </button>
      {error ? (
        <span className="errorText" role="alert">
          {error}
        </span>
      ) : null}
    </form>
  );
}

export default ReportButton;
