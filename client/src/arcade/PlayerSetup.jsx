import { useState } from "react";
import styles from "./Arcade.module.css";

function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset className={styles.choice}>
      <legend>{legend}</legend>
      <div>
        {options.map(([option, label]) => (
          <label key={option} data-checked={option === value}>
            <input
              type="radio"
              className="srOnly"
              name={name}
              checked={option === value}
              onChange={() => onChange(option)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Calls onStart with [{ computer }], one entry per player. */
function PlayerSetup({ onStart }) {
  const [count, setCount] = useState(2);
  const [computer, setComputer] = useState(true);

  function handleSubmit(event) {
    event.preventDefault();
    onStart(Array.from({ length: count }, (_, index) => ({ computer: computer && index > 0 })));
  }

  return (
    <form className={styles.setup} onSubmit={handleSubmit}>
      <Choice
        legend="Play against"
        name="opponent"
        value={computer}
        onChange={setComputer}
        options={[
          [true, "Computer"],
          [false, "Friends on this device"],
        ]}
      />
      <Choice
        legend="Players"
        name="count"
        value={count}
        onChange={setCount}
        options={[
          [2, "2"],
          [3, "3"],
          [4, "4"],
        ]}
      />
      <button type="submit" className="btn btnPrimary">
        Start game
      </button>
    </form>
  );
}

export default PlayerSetup;
