import styles from "./Arcade.module.css";

const PIPS = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
};

export const rollDie = () => 1 + Math.floor(Math.random() * 6);

/** The die is the roll button. */
function Dice({ value, disabled, onRoll, color }) {
  return (
    <button
      type="button"
      className={styles.die}
      disabled={disabled}
      onClick={onRoll}
      aria-label={value ? `Roll the die. Last roll: ${value}` : "Roll the die"}
      style={{ "--player": color }}
    >
      <svg viewBox="0 0 30 30" aria-hidden="true">
        {(PIPS[value] || []).map(([row, column]) => (
          <circle key={`${row}${column}`} cx={7 + column * 8} cy={7 + row * 8} r="2.7" />
        ))}
      </svg>
      <span>{disabled ? "Wait" : "Roll"}</span>
    </button>
  );
}

export default Dice;
