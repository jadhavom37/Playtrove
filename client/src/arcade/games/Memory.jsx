import { useEffect, useState } from "react";
import { fetchRandomGames } from "../../api";
import Cover from "../../components/Cover";
import { useAsync } from "../../hooks/useAsync";
import styles from "../Arcade.module.css";
import { useBestScore } from "../useBestScore";

const PAIRS = 8;

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

async function deal() {
  const games = await fetchRandomGames({ limit: PAIRS });
  if (games.length < PAIRS) {
    throw new Error("The catalogue needs at least eight games to deal from.");
  }
  return shuffle([...games, ...games]);
}

function Table({ cards, onNewGame }) {
  const [picked, setPicked] = useState([]);
  const [matched, setMatched] = useState(() => new Set());
  const [turns, setTurns] = useState(0);
  const [best, submitBest] = useBestScore("memory", true);
  const done = matched.size === PAIRS;

  useEffect(() => {
    if (picked.length < 2) {
      return undefined;
    }
    const [first, second] = picked.map((index) => cards[index].id);
    if (first === second) {
      setMatched((current) => new Set(current).add(first));
      setPicked([]);
      return undefined;
    }
    const timer = setTimeout(() => setPicked([]), 900);
    return () => clearTimeout(timer);
  }, [picked, cards]);

  useEffect(() => {
    if (done) {
      submitBest(turns);
    }
  }, [done, turns, submitBest]);

  function pick(index) {
    if (picked.length === 2 || picked.includes(index)) {
      return;
    }
    if (picked.length === 1) {
      setTurns((current) => current + 1);
    }
    setPicked([...picked, index]);
  }

  return (
    <div className={styles.table}>
      <div className={styles.memory}>
        {cards.map((game, index) => {
          const found = matched.has(game.id);
          const faceUp = found || picked.includes(index);
          return (
            <button
              key={index}
              type="button"
              data-found={found}
              disabled={found}
              aria-label={faceUp ? game.title : `Card ${index + 1}, face down`}
              onClick={() => pick(index)}
            >
              {faceUp ? <Cover game={game} eager /> : null}
            </button>
          );
        })}
      </div>
      <div className={styles.side}>
        <p className={styles.scoreLine}>
          Turns <b>{turns}</b> Best <b>{best ?? "none yet"}</b>
        </p>
        <p className={styles.message} role="status">
          {done ? `All eight pairs in ${turns} turns!` : `${matched.size} of ${PAIRS} pairs found.`}
        </p>
        <button type="button" className="btn btnPrimary" onClick={onNewGame}>
          New deal
        </button>
      </div>
    </div>
  );
}

function Memory() {
  const [round, setRound] = useState(0);
  const { data, error, loading } = useAsync(deal, round);
  const newDeal = () => setRound((current) => current + 1);

  if (error) {
    return (
      <div className="notice">
        <p>{error.message}</p>
        <button type="button" className="btn" onClick={newDeal}>
          Try again
        </button>
      </div>
    );
  }
  if (loading || !data) {
    return <p role="status">Dealing the covers…</p>;
  }
  return <Table key={round} cards={data} onNewGame={newDeal} />;
}

export default Memory;
