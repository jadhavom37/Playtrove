import { useState } from "react";
import { Link } from "react-router-dom";
import { dismissReports, fetchReports, removeReview } from "../api";
import { useAuth } from "../context/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { useTitle } from "../hooks/useTitle";
import styles from "./ModerationPage.module.css";
import NotFoundPage from "./NotFoundPage";

function Reports() {
  const { data, error, reload } = useAsync(fetchReports);
  const [failed, setFailed] = useState("");

  async function act(request) {
    setFailed("");
    try {
      await request();
    } catch (actionError) {
      // Another moderator may have dealt with it already.
      if (actionError.status !== 404) {
        setFailed(actionError.message);
      }
    }
    reload();
  }

  if (error) {
    return <p className="notice">{error.message}</p>;
  }
  if (!data) {
    return <p role="status">Loading reports…</p>;
  }
  return (
    <>
      {failed ? (
        <p className="errorText" role="alert">
          {failed}
        </p>
      ) : null}
      {data.length ? (
        <ul className={styles.list}>
          {data.map((review) => (
            <li key={review.id}>
              <h2>
                <Link to={`/games/${review.game_id}`}>{review.title}</Link>
              </h2>
              <p className={styles.facts}>
                By {review.username}, {review.rating}/10. Reported {review.reports}{" "}
                {review.reports === 1 ? "time" : "times"} for {review.reasons.join(", ")}.
              </p>
              <p className={styles.text}>{review.review_text}</p>
              <div className={styles.actions}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => act(() => dismissReports(review.id))}
                >
                  Keep review
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    window.confirm("Delete this review? This can't be undone.") &&
                    act(() => removeReview(review.id))
                  }
                >
                  Delete review
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="notice">No reviews are waiting to be checked.</p>
      )}
    </>
  );
}

function ModerationPage() {
  useTitle("Reported reviews");
  const { user, bootstrapping } = useAuth();
  if (!user?.is_admin && !bootstrapping) {
    return <NotFoundPage />;
  }
  return (
    <div className={`page ${styles.page}`}>
      <h1>Reported reviews</h1>
      {user ? <Reports /> : null}
    </div>
  );
}

export default ModerationPage;
