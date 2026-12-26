import grid from "./GameGrid.module.css";
import styles from "./Skeleton.module.css";

/** Grey shapes where the content will be: a large picture, game cards, or both. */
function Skeleton({ label, picture = false, cards = 0 }) {
  return (
    <div className={styles.skeleton} role="status">
      <span className="srOnly">{label}</span>
      {picture ? <div className={styles.picture} /> : null}
      {cards ? (
        <div className={grid.grid}>
          {Array.from({ length: cards }, (_, index) => (
            <div key={index} className={styles.card}>
              <i />
              <b />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default Skeleton;
