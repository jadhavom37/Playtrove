import styles from "./Arcade.module.css";

function OpponentToggle({ computer, onChange }) {
  return (
    <div className={styles.toggle} role="group" aria-label="Play against">
      <button type="button" aria-pressed={computer} onClick={() => onChange(true)}>
        Computer
      </button>
      <button type="button" aria-pressed={!computer} onClick={() => onChange(false)}>
        A friend
      </button>
    </div>
  );
}

export default OpponentToggle;
