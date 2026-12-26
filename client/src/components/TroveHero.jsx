import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchRandomGames } from "../api";
import { MOODS } from "../content/home";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useScrollScene } from "../hooks/useScrollScene";
import { between } from "../lib/progress";
import Cover from "./Cover";
import styles from "./TroveHero.module.css";

const PICKS = 3;

/** The first screen: a tunnel of game boxes that answers with games for a mood. */
function TroveHero({ games, total }) {
  const navigate = useNavigate();
  const section = useRef(null);
  const stage = useRef(null);
  const slots = useRef([]);
  const scene = useRef(null);
  const progress = useRef(0);
  const request = useRef(0);
  const [ready, setReady] = useState(false);
  const [mood, setMood] = useState(null);
  const [picks, setPicks] = useState([]);
  const [failed, setFailed] = useState(false);
  const [pointed, setPointed] = useState(null);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const tall = useMediaQuery("(min-height: 600px)");
  const flies = ready && tall && !still;

  useEffect(() => {
    if (!games.length) {
      return undefined;
    }
    let cancelled = false;
    let created = null;
    function giveUp() {
      setReady(false);
    }
    import("../three/troveScene")
      .then(({ createTroveScene }) => {
        if (cancelled) {
          return;
        }
        created = createTroveScene({
          host: stage.current,
          games,
          still,
          onHover: setPointed,
          onOpen: (game) => navigate(`/games/${game.id}`),
          onLost: giveUp,
        });
        created.setProgress(progress.current);
        scene.current = created;
        setReady(true);
      })
      // Without 3D the page still works, with flat covers.
      .catch(giveUp);
    return () => {
      cancelled = true;
      scene.current = null;
      created?.dispose();
      setReady(false);
    };
  }, [games, still, navigate]);

  useEffect(() => {
    if (ready) {
      scene.current?.show(picks.map((game, index) => ({ game, element: slots.current[index] })));
    }
  }, [ready, picks]);

  useScrollScene(
    section,
    (value) => {
      progress.current = value;
      scene.current?.setProgress(value);
      const { style } = section.current;
      style.setProperty("--copy", 1 - between(value, 0.02, 0.12));
      style.setProperty("--end", between(value, 0.84, 0.94));
      section.current.dataset.flying = String(value > 0.12);
      section.current.dataset.gathered = String(value > 0.42);
    },
    flies
  );

  async function choose(next) {
    request.current += 1;
    const mine = request.current;
    setMood(next);
    setFailed(false);
    if (!next) {
      setPicks([]);
      return;
    }
    try {
      const found = await fetchRandomGames({ ...next.filter, limit: PICKS });
      if (mine === request.current) {
        setPicks(found);
      }
    } catch {
      if (mine === request.current) {
        setPicks([]);
        setFailed(true);
      }
    }
  }

  const picked = mood && picks.length > 0;
  return (
    <section ref={section} className={styles.scene} data-flies={flies} aria-labelledby="hero-title">
      <div className={styles.pin}>
        <div ref={stage} className={styles.stage} data-ready={ready} aria-hidden="true" />
        <div className={styles.copy}>
          <h1 id="hero-title" className={picked ? "heading-5" : "heading-1"}>
            Find a game <br />
            for the mood you're in
          </h1>
          {picked ? (
            <>
              <h2 className={styles.found}>{mood.heading}</h2>
              <ul className={styles.picks}>
                {picks.map((game, index) => (
                  <li key={index}>
                    <Link to={`/games/${game.id}`}>
                      <span
                        ref={(element) => {
                          slots.current[index] = element;
                        }}
                        className={styles.slot}
                      >
                        {ready ? null : <Cover game={game} eager />}
                      </span>
                      <span className={`title-4 ${styles.title}`}>{game.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="title-1">
              Tell us how you want to feel and we'll pull three games off the wall for you.
            </p>
          )}
          <div className={styles.moods} role="group" aria-label="Pick a mood">
            {MOODS.map((option) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={mood === option}
                onClick={() => choose(mood === option ? null : option)}
              >
                {option.label}
              </button>
            ))}
            {picked ? (
              <button type="button" onClick={() => choose(mood)}>
                Show three others
              </button>
            ) : null}
          </div>
          <div className={styles.action}>
            <Link className="btn btnPrimary" to="/browse">
              Browse all {total} games
            </Link>
            <p className="caption-2">Free, and no account needed</p>
          </div>
          <p className="srOnly" role="status">
            {picked ? `${mood.heading}: ${picks.map((game) => game.title).join(", ")}` : ""}
          </p>
          {failed ? (
            <p role="alert" className="errorText">
              Those games didn't load. Pick the mood again to retry.
            </p>
          ) : null}
        </div>
        {flies ? (
          <p className={`heading-4 ${styles.end}`}>{total} games, one trove</p>
        ) : null}
        <p className={`caption-2 ${styles.hint}`} data-show={ready} data-pointed={pointed !== null} aria-hidden="true">
          {pointed ? `${pointed.title}, ${pointed.release_year}` : "Drag to spin the wall"}
        </p>
      </div>
    </section>
  );
}

export default TroveHero;
