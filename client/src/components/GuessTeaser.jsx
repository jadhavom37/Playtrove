import { Link } from "react-router-dom";
import { API_URL } from "../api";
import styles from "./GuessTeaser.module.css";

function GuessTeaser() {
  return (
    <article className={styles.teaser} aria-labelledby="guess-title">
      <img
        src={`${API_URL}/api/guess/picture`}
        alt=""
        loading="lazy"
        onError={(event) => {
          event.currentTarget.hidden = true;
        }}
      />
      <div>
        <h3 id="guess-title" className="heading-5">
          Guess the game
        </h3>
        <p>One blurred screenshot and six guesses to name it.</p>
      </div>
      <Link className="btn" to="/guess">
        Play today's puzzle
      </Link>
    </article>
  );
}

export default GuessTeaser;
