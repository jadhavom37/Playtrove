import { Link } from "react-router-dom";
import { API_URL } from "../api";
import styles from "./GuessTeaser.module.css";

function GuessTeaser() {
  return (
    <section className={styles.teaser} aria-labelledby="guess-title">
      <img
        src={`${API_URL}/api/guess/picture`}
        alt=""
        loading="lazy"
        onError={(event) => {
          event.currentTarget.hidden = true;
        }}
      />
      <div>
        <h2 id="guess-title">Guess the game</h2>
        <p>One blurred screenshot, six guesses, a new mystery every day.</p>
      </div>
      <Link className="btn btnPrimary" to="/guess">
        Play today's puzzle
      </Link>
    </section>
  );
}

export default GuessTeaser;
