import styles from "./ReviewList.module.css";

function ReviewList({ reviews }) {
  return (
    <section className={styles.wrapper}>
      <h3>User Reviews</h3>
      {!reviews.length ? (
        <p>No reviews yet. Be the first one!</p>
      ) : (
        <ul className={styles.list}>
          {reviews.map((review) => (
            <li key={review.id} className={styles.item}>
              <div className={styles.header}>
                <strong>{review.username}</strong>
                <span>{review.rating}/10</span>
              </div>
              <p>{review.review_text}</p>
              <small>{new Date(review.created_at).toLocaleString()}</small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default ReviewList;
