import { Link, useSearchParams } from "react-router-dom";
import { fetchGames, fetchGenres } from "../api";
import GameGrid from "../components/GameGrid";
import Icon from "../components/Icon";
import Skeleton from "../components/Skeleton";
import { useAsync } from "../hooks/useAsync";
import { useTitle } from "../hooks/useTitle";
import styles from "./BrowsePage.module.css";

const SORTS = [
  ["critics", "Critic score"],
  ["players", "Player rating"],
  ["newest", "Newest first"],
  ["oldest", "Oldest first"],
  ["title", "A to Z"],
];

/** All filters live in the URL, so results can be shared and Back works. */
function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const genre = params.get("genre") || "";
  const tag = params.get("tag") || "";
  const sort = params.get("sort") || "critics";
  const page = params.get("page") || "1";

  const name = q ? `Search: ${q}` : genre ? `${genre} games` : tag || "All games";
  useTitle(Number(page) > 1 ? `${name}, page ${page}` : name);
  const { data: genres } = useAsync(fetchGenres);
  const { data, error, loading, reload } = useAsync(
    () => fetchGames({ q, genre, tag, sort, page }),
    params.toString()
  );

  function update(changes) {
    const next = new URLSearchParams(params);
    // Any new filter starts again from the first page.
    next.delete("page");
    for (const [name, value] of Object.entries(changes)) {
      if (value) {
        next.set(name, value);
      } else {
        next.delete(name);
      }
    }
    setParams(next);
  }

  function goToPage(number) {
    update({ page: number > 1 ? String(number) : "" });
    window.scrollTo(0, 0);
  }

  const heading = q ? `Results for “${q}”` : genre || tag || "All games";

  return (
    <div className="page">
      <div className={styles.head}>
        <div>
          <h1>{heading}</h1>
          <p className={styles.count} role="status">
            {data ? `${data.total} ${data.total === 1 ? "game" : "games"}` : loading ? "Loading…" : ""}
          </p>
        </div>
        <label className={styles.sort}>
          Sort by
          <select
            className="field"
            value={sort}
            onChange={(event) => update({ sort: event.target.value })}
          >
            {SORTS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.filters} role="group" aria-label="Genre">
        <button type="button" aria-pressed={!genre} onClick={() => update({ genre: "" })}>
          All
        </button>
        {(genres || []).map((option) => (
          <button
            key={option.genre}
            type="button"
            aria-pressed={genre === option.genre}
            onClick={() => update({ genre: option.genre })}
          >
            {option.genre}
          </button>
        ))}
      </div>

      {q || tag ? (
        <div className={styles.active}>
          {q ? (
            <button type="button" className="btn" onClick={() => update({ q: "" })}>
              Clear search “{q}”
              <Icon name="close" size={16} />
            </button>
          ) : null}
          {tag ? (
            <button type="button" className="btn" onClick={() => update({ tag: "" })}>
              Remove tag {tag}
              <Icon name="close" size={16} />
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div className="notice">
          <p>{error.message}</p>
          <button type="button" className={`btn ${styles.retry}`} onClick={reload}>
            Try again
          </button>
        </div>
      ) : null}

      {data ? (
        <div className={styles.results} aria-busy={loading}>
          {data.games.length ? (
            <GameGrid games={data.games} />
          ) : (
            <p className="notice">
              Nothing matches those filters.{" "}
              <Link className="textLink" to="/browse">
                Show all games
              </Link>
            </p>
          )}
          {data.pages > 1 ? (
            <nav className={styles.pager} aria-label="Pages">
              <button
                type="button"
                className="btn"
                disabled={data.page <= 1}
                onClick={() => goToPage(data.page - 1)}
              >
                Previous
              </button>
              <span>
                Page {data.page} of {data.pages}
              </span>
              <button
                type="button"
                className="btn"
                disabled={data.page >= data.pages}
                onClick={() => goToPage(data.page + 1)}
              >
                Next
              </button>
            </nav>
          ) : null}
        </div>
      ) : loading ? (
        <Skeleton label="Loading games…" cards={12} />
      ) : null}
    </div>
  );
}

export default BrowsePage;
