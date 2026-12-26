import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { deleteReview, fetchGameById, submitReview, updateReview } from "../api";
import Cover from "../components/Cover";
import Icon from "../components/Icon";
import ReviewForm from "../components/ReviewForm";
import ReviewList from "../components/ReviewList";
import SaveButton from "../components/SaveButton";
import Scores from "../components/Scores";
import Screenshots from "../components/Screenshots";
import Shelf from "../components/Shelf";
import Skeleton from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { useConfirm } from "../hooks/useConfirm";
import { useTitle } from "../hooks/useTitle";
import { playLabel } from "../lib/links";
import styles from "./GamePage.module.css";

function OwnReview({ review, game, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [ask, dialog] = useConfirm();
  const [error, setError] = useState("");

  async function handleDelete() {
    const sure = await ask({
      title: `Delete your review of ${game.title}?`,
      text: "This can't be undone.",
      action: "Delete review",
    });
    if (!sure) {
      return;
    }
    try {
      await deleteReview(review.id);
      onChanged();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  if (editing) {
    return (
      <ReviewForm
        review={review}
        onCancel={() => setEditing(false)}
        onSubmit={async (values) => {
          await updateReview(review.id, values);
          setEditing(false);
          onChanged();
        }}
      />
    );
  }
  return (
    <div className={styles.panel}>
      <h3>Your review: {review.rating}/10</h3>
      <p className={styles.ownText}>{review.review_text}</p>
      {error ? (
        <p className="errorText" role="alert">
          {error}
        </p>
      ) : null}
      <div className={styles.actions}>
        <button type="button" className="btn" onClick={() => setEditing(true)}>
          Edit review
        </button>
        <button type="button" className="btn" onClick={handleDelete}>
          Delete review
        </button>
      </div>
      {dialog}
    </div>
  );
}

function GamePage() {
  const { id } = useParams();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { data, error, reload } = useAsync(() => fetchGameById(id), id);
  // While the next game loads, don't show the previous one under its URL.
  const game = data && String(data.id) === String(Number(id)) ? data : null;
  useTitle(game && `${game.title} (${game.release_year})`);

  if (error) {
    const missing = error.status === 404 || error.status === 400;
    return (
      <div className={`page ${styles.message}`}>
        <h1>{missing ? "That game isn't in the trove" : "This game didn't load"}</h1>
        <p>{missing ? "The link may be old, or the game was removed." : error.message}</p>
        {missing ? (
          <Link className="btn btnPrimary" to="/browse">
            Browse all games
          </Link>
        ) : (
          <button type="button" className="btn btnPrimary" onClick={reload}>
            Try again
          </button>
        )}
      </div>
    );
  }
  if (!game) {
    return (
      <div className="page">
        <Skeleton label="Loading game…" picture />
      </div>
    );
  }

  const ownReview = user && game.reviews.find((review) => review.user_id === user.id);
  const otherReviews = game.reviews.filter((review) => review !== ownReview);

  return (
    <article>
      <div className={styles.hero}>
        {game.screenshots.length ? (
          <div className={styles.backdrop}>
            <img className="parallax" src={game.screenshots[0]} alt="" />
          </div>
        ) : null}
        <div className={styles.heroInner}>
          <div className={styles.cover}>
            <Cover game={game} eager />
          </div>
          <div className={styles.summary}>
            <h1>{game.title}</h1>
            <p className={styles.facts}>
              <Link to={`/browse?${new URLSearchParams({ genre: game.genre })}`}>{game.genre}</Link>
              , {game.release_year}
              {game.developer ? `, by ${game.developer}` : ""}
            </p>
            <p className={styles.description}>{game.description}</p>
            <Scores game={game} />
            <div className={styles.actions}>
              {game.game_url ? (
                <a className="btn btnPrimary" href={game.game_url} target="_blank" rel="noreferrer">
                  <Icon name="play" filled size={16} />
                  {playLabel(game.game_url)}
                </a>
              ) : null}
              {game.steam_app_id ? (
                <a
                  className="btn btnPrimary"
                  href={`https://store.steampowered.com/app/${game.steam_app_id}/`}
                  target="_blank"
                  rel="noreferrer"
                >
                  View on Steam
                  <Icon name="external" size={16} />
                </a>
              ) : null}
              <SaveButton game={game} />
            </div>
            {game.tags.length ? (
              <ul className={styles.tags} aria-label="Tags">
                {game.tags.map((tag) => (
                  <li key={tag}>
                    <Link to={`/browse?${new URLSearchParams({ tag })}`}>{tag}</Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </div>

      <div className={`page ${styles.sections}`}>
        <Screenshots key={game.id} game={game} />

        <section aria-labelledby="reviews-title">
          <h2 id="reviews-title">Player reviews</h2>
          <div className={styles.reviews}>
            <div>
              {ownReview ? (
                <OwnReview key={ownReview.id} review={ownReview} game={game} onChanged={reload} />
              ) : user ? (
                <ReviewForm
                  key={game.id}
                  draftKey={`playtrove-draft-${user.id}-${game.id}`}
                  onSubmit={async (values) => {
                    await submitReview({ game_id: game.id, ...values });
                    reload();
                  }}
                />
              ) : (
                <div className={styles.panel}>
                  <h3>Played it?</h3>
                  <p>
                    <Link className="textLink" to="/login" state={{ from: pathname }}>
                      Log in
                    </Link>{" "}
                    or{" "}
                    <Link className="textLink" to="/register" state={{ from: pathname }}>
                      sign up
                    </Link>{" "}
                    to leave a review.
                  </p>
                </div>
              )}
            </div>
            <div>
              {game.review_count > game.reviews.length ? (
                <p className="notice">Showing the latest {game.reviews.length} reviews.</p>
              ) : null}
              <ReviewList reviews={otherReviews} />
            </div>
          </div>
        </section>

        <Shelf title="More like this" games={game.similar} />
      </div>
    </article>
  );
}

export default GamePage;
