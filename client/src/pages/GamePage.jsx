import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchGameById, submitReview } from "../api";
import ReviewForm from "../components/ReviewForm";
import ReviewList from "../components/ReviewList";
import styles from "./GamePage.module.css";

function GamePage() {
  const { id } = useParams();
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadGameDetails() {
    try {
      setError("");
      const data = await fetchGameById(id);
      setGame(data);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGameDetails();
  }, [id]);

  async function handleReviewSubmit(payload) {
    await submitReview(payload);
    await loadGameDetails();
  }

  if (loading) {
    return <main className={styles.container}>Loading game details...</main>;
  }

  if (error || !game) {
    return (
      <main className={styles.container}>
        <p>{error || "Game not found."}</p>
        <Link to="/">Back to Homepage</Link>
      </main>
    );
  }

  return (
    <main className={styles.container}>
      <Link to="/" className={styles.backLink}>
        ← Back to Homepage
      </Link>

      <section className={styles.hero}>
        <img src={game.cover_image_url} alt={game.title} className={styles.cover} />
        <div>
          <h1>{game.title}</h1>
          <p>{game.genre} | {game.release_year}</p>
          <p>Average Rating: {game.average_rating}/10</p>
          {game.game_url ? (
            <p>
              <a
                href={game.game_url}
                target="_blank"
                rel="noreferrer"
                className={styles.playLink}
              >
                Play this game on itch.io
              </a>
            </p>
          ) : null}
          <p className={styles.description}>{game.description}</p>
        </div>
      </section>

      <section>
        <h2>Screenshots</h2>
        <div className={styles.screenshotGrid}>
          {game.screenshots.map((shot, index) => (
            <img key={shot} src={shot} alt={`${game.title} screenshot ${index + 1}`} />
          ))}
        </div>
      </section>

      <ReviewForm gameId={game.id} onSubmit={handleReviewSubmit} />
      <ReviewList reviews={game.reviews} />
    </main>
  );
}

export default GamePage;
