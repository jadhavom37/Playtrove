import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL, checkGuesses, fetchPuzzle } from "../api";
import Cover from "../components/Cover";
import Skeleton from "../components/Skeleton";
import { useAsync } from "../hooks/useAsync";
import { useTitle } from "../hooks/useTitle";
import {
  loadGuesses,
  loadStats,
  recordResult,
  saveGuesses,
  shareText,
} from "../lib/guessStats";
import styles from "./GuessPage.module.css";

const SUGGESTIONS = 6;
// How blurred the picture is after 0, 1, 2… wrong guesses, in % of its width.
const BLUR = [4.2, 3.1, 2.2, 1.4, 0.8, 0.35];
const NEW_PUZZLE = 409;

const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .toLowerCase()
    .trim();

/** Games matching what was typed; titles that start with it come first. */
function findGames(games, typed) {
  const query = plain(typed);
  if (!query) {
    return [];
  }
  const starts = (game) => (plain(game.title).startsWith(query) ? 0 : 1);
  return games
    .filter((game) => plain(game.title).includes(query))
    .sort((a, b) => starts(a) - starts(b))
    .slice(0, SUGGESTIONS);
}

function GuessForm({ games, busy, onGuess }) {
  const [typed, setTyped] = useState("");
  const matches = findGames(games, typed);

  function choose(game) {
    setTyped("");
    onGuess(game.id);
  }

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        const exact = matches.find((game) => plain(game.title) === plain(typed));
        const choice = exact || (matches.length === 1 ? matches[0] : null);
        if (choice && !busy) {
          choose(choice);
        }
      }}
    >
      <label htmlFor="guess">Which game is this?</label>
      <input
        id="guess"
        className="field"
        autoComplete="off"
        placeholder="Type a title, then pick it"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
      />
      {matches.length ? (
        <ul>
          {matches.map((game) => (
            <li key={game.id}>
              <button type="button" disabled={busy} onClick={() => choose(game)}>
                {game.title} <span>{game.release_year}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {typed && !matches.length ? <p>No game with that title here. Try another spelling.</p> : null}
    </form>
  );
}

function GuessRow({ result }) {
  if (result.correct) {
    return (
      <li data-correct="true">
        <strong>{result.title}</strong>
        <span>That's it!</span>
      </li>
    );
  }
  const { answer_is: direction, value: year } = result.year;
  return (
    <li>
      <strong>{result.title}</strong>
      <span data-match={result.genre.match}>
        {result.genre.match ? `Same genre: ${result.genre.value}` : `Not ${result.genre.value}`}
      </span>
      <span data-match={direction === "same"}>
        {direction === "same" ? `Same year: ${year}` : `Released ${direction} than ${year}`}
      </span>
      {result.shared_tags.length ? (
        <span data-match="true">Shares: {result.shared_tags.join(", ")}</span>
      ) : null}
    </li>
  );
}

function Ending({ puzzle, progress, stats }) {
  const [shared, setShared] = useState("");
  const { answer, results, solved } = progress;

  async function share() {
    const text = shareText(puzzle.number, results, solved, puzzle.max_guesses);
    try {
      await navigator.clipboard.writeText(`${text}\n${window.location.origin}/guess`);
      setShared("Copied. Paste it anywhere.");
    } catch {
      setShared("Your browser didn't allow copying.");
    }
  }

  return (
    <div className={styles.ending}>
      <div className={styles.cover}>
        <Cover game={answer} eager />
      </div>
      <div>
        <h2>{solved ? `Got it in ${results.length}!` : "Out of guesses"}</h2>
        <p>
          It was{" "}
          <Link className="textLink" to={`/games/${answer.id}`}>
            {answer.title}
          </Link>
          . {answer.description}
        </p>
        <p className={styles.stats}>
          Played <b>{stats.played}</b> Won <b>{stats.won}</b> Streak <b>{stats.streak}</b> Best{" "}
          <b>{stats.best}</b>
        </p>
        <button type="button" className="btn btnPrimary" onClick={share}>
          Copy result
        </button>
        <p role="status">{shared}</p>
        <p className={styles.next}>The next mystery arrives at midnight in New York.</p>
      </div>
    </div>
  );
}

function Puzzle({ puzzle, onNewPuzzle }) {
  const [guesses, setGuesses] = useState(() => loadGuesses(puzzle.day));
  const [progress, setProgress] = useState(null);
  const [stats, setStats] = useState(loadStats);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [pictureFailed, setPictureFailed] = useState(false);

  // The server works out every result from the list of guesses, so a refresh
  // only has to send the saved list again.
  useEffect(() => {
    if (!guesses.length) {
      return undefined;
    }
    let cancelled = false;
    setError(null);
    checkGuesses(puzzle.day, guesses).then(
      (data) => {
        if (!cancelled) {
          setProgress(data);
          saveGuesses(puzzle.day, guesses);
          if (data.over) {
            setStats(recordResult(puzzle.day, data.solved));
          }
        }
      },
      (checkError) => !cancelled && setError(checkError)
    );
    return () => {
      cancelled = true;
    };
  }, [guesses, puzzle.day, attempt]);

  const results = progress?.results || [];
  const over = Boolean(progress?.over);
  const checking = guesses.length > results.length;
  const wrong = results.filter((result) => !result.correct).length;
  const left = puzzle.max_guesses - results.length;

  return (
    <div className={styles.puzzle}>
      <div className={styles.picture}>
        {pictureFailed ? (
          <p>The picture didn't load, so you'll have to go by the clues.</p>
        ) : (
          <img
            src={`${API_URL}/api/guess/picture?day=${puzzle.day}`}
            alt={over ? `Screenshot from ${progress.answer.title}` : "Blurred screenshot of the mystery game"}
            style={{ "--blur": over ? 0 : BLUR[Math.min(wrong, BLUR.length - 1)] }}
            onError={() => setPictureFailed(true)}
          />
        )}
      </div>

      <div className={styles.play}>
        {error ? (
          <div className="notice" role="alert">
            <p>{error.message}</p>
            <button
              type="button"
              className="btn"
              onClick={
                error.status === NEW_PUZZLE ? onNewPuzzle : () => setAttempt((count) => count + 1)
              }
            >
              {error.status === NEW_PUZZLE ? "Load the new puzzle" : "Try again"}
            </button>
          </div>
        ) : over ? (
          <Ending puzzle={puzzle} progress={progress} stats={stats} />
        ) : (
          <>
            <GuessForm
              games={puzzle.games.filter((game) => !guesses.includes(game.id))}
              busy={checking}
              onGuess={(id) => setGuesses([...guesses, id])}
            />
            <p className={styles.left} role="status">
              {checking ? "Checking…" : `${left} ${left === 1 ? "guess" : "guesses"} left`}
            </p>
          </>
        )}

        {progress?.clues.length && !over ? (
          <dl className={styles.clues}>
            {progress.clues.map((clue) => (
              <div key={clue.label}>
                <dt>{clue.label}</dt>
                <dd>{clue.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {results.length ? (
          <ol className={styles.guesses} aria-label="Your guesses">
            {results.map((result) => (
              <GuessRow key={result.id} result={result} />
            ))}
          </ol>
        ) : null}
      </div>
    </div>
  );
}

function GuessPage() {
  useTitle("Guess the game: a daily video game puzzle");
  const { data: puzzle, error, reload } = useAsync(fetchPuzzle);

  return (
    <div className="page">
      <h1>Guess the game</h1>
      <p className={styles.lead}>
        Name the game behind the blur. Every wrong guess sharpens the picture and unlocks a clue.
        {puzzle ? ` Puzzle ${puzzle.number}.` : ""}
      </p>
      {error ? (
        <div className="notice">
          <p>{error.message}</p>
          <button type="button" className="btn" onClick={reload}>
            Try again
          </button>
        </div>
      ) : puzzle ? (
        <Puzzle key={puzzle.day} puzzle={puzzle} onNewPuzzle={reload} />
      ) : (
        <Skeleton label="Setting up today's puzzle…" picture />
      )}
    </div>
  );
}

export default GuessPage;
