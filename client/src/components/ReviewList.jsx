import styles from "./ReviewList.module.css";

function ReviewList({ reviews }) {
  if (!reviews.length) {
    return <p className="notice">No reviews from other players yet.</p>;
  }
  return (
    <ul className={styles.list}>
      {reviews.map((review) => (
        <li key={review.id}>
          <div className={styles.header}>
            <strong>{review.username}</strong>
            <span className={styles.rating}>{review.rating}/10</span>
            <time dateTime={review.created_at}>
              {new Date(review.created_at).toLocaleDateString(undefined, { dateStyle: "medium" })}
            </time>
          </div>
          <p>{review.review_text}</p>
        </li>
      ))}
    </ul>
  );
}

export default ReviewList;
