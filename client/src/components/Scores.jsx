import styles from "./Scores.module.css";

/** Player rating and critic score, saying so plainly when there is neither. */
function Scores({ game }) {
  const { average_rating: rating, review_count: count, critic_score: critics } = game;
  return (
    <span className={styles.scores}>
      {count ? (
        <span>
          <b>{Number(rating).toFixed(1)}</b> players ({count})
        </span>
      ) : null}
      {critics ? (
        <span>
          <b>{critics}</b> critics
        </span>
      ) : null}
      {!count && !critics ? <span>No ratings yet</span> : null}
    </span>
  );
}

export default Scores;
