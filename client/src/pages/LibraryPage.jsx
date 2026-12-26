import { Link, Navigate } from "react-router-dom";
import { fetchLibrary } from "../api";
import Cover from "../components/Cover";
import GameGrid from "../components/GameGrid";
import Skeleton from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { useTitle } from "../hooks/useTitle";
import styles from "./LibraryPage.module.css";

function Library() {
  const { data, error, reload } = useAsync(fetchLibrary);

  if (error) {
    return (
      <div className="notice">
        <p>{error.message}</p>
        <button type="button" className="btn" onClick={reload}>
          Try again
        </button>
      </div>
    );
  }
  if (!data) {
    return <Skeleton label="Loading your library…" cards={6} />;
  }

  return (
    <>
      <section>
        <h2>Saved games</h2>
        {data.saved.length ? (
          <GameGrid games={data.saved} />
        ) : (
          <p className="notice">
            Nothing saved yet. Use the bookmark on any game to keep it here.{" "}
            <Link className="textLink" to="/browse">
              Browse games
            </Link>
          </p>
        )}
      </section>
      <section>
        <h2>Your reviews</h2>
        {data.reviews.length ? (
          <ul className={styles.reviews}>
            {data.reviews.map((review) => (
              <li key={review.id}>
                <div className={styles.cover}>
                  <Cover game={review} />
                </div>
                <div>
                  <h3>
                    <Link to={`/games/${review.game_id}`}>{review.title}</Link>
                  </h3>
                  <p className={styles.rating}>{review.rating}/10</p>
                  <p>{review.review_text}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="notice">Games you review will be listed here.</p>
        )}
      </section>
    </>
  );
}

function LibraryPage() {
  useTitle("Library");
  const { user, bootstrapping } = useAuth();

  if (!user && !bootstrapping) {
    return <Navigate to="/login" replace state={{ from: "/library" }} />;
  }
  return (
    <div className={`page ${styles.sections}`}>
      <h1>Your library</h1>
      {user ? (
        <Library />
      ) : (
        <Skeleton label="Loading your library…" cards={6} />
      )}
    </div>
  );
}

export default LibraryPage;
