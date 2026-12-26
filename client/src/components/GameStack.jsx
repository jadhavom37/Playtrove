import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { playLabel } from "../lib/links";
import { between } from "../lib/progress";
import Cover from "./Cover";
import styles from "./GameStack.module.css";
import Icon from "./Icon";

/** Large game cards that stay in place while the next one slides over them. */
function GameStack({ games }) {
  const list = useRef(null);
  const animated = useMediaQuery("(prefers-reduced-motion: no-preference) and (min-height: 560px)");

  useEffect(() => {
    if (!animated) {
      return undefined;
    }
    const cards = [...list.current.children];
    let frame = 0;
    function draw() {
      frame = 0;
      const tops = cards.map((card) => card.getBoundingClientRect().top);
      cards.forEach((card, index) => {
        const covered = index + 1 < cards.length ? 1 - (tops[index + 1] - tops[index]) / card.offsetHeight : 0;
        card.style.setProperty("--covered", between(covered, 0, 1).toFixed(3));
      });
    }
    function wake() {
      frame ||= requestAnimationFrame(draw);
    }
    draw();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      cards.forEach((card) => card.style.removeProperty("--covered"));
    };
  }, [animated, games]);

  return (
    <ul ref={list} className={styles.stack} data-animated={animated}>
      {games.map((game) => (
        <li key={game.id}>
          <article className={styles.card}>
            <div className={styles.art}>
              <Cover game={{ ...game, cover_image_url: game.screenshots[0] || game.cover_image_url }} />
            </div>
            <div className={styles.copy}>
              <div>
                <h3 className="heading-5">
                  <Link to={`/games/${game.id}`}>{game.title}</Link>
                </h3>
                <p>{game.description}</p>
              </div>
              <a className="btn" href={game.game_url} target="_blank" rel="noreferrer">
                <Icon name="play" filled size={16} />
                {playLabel(game.game_url)}
                <span className="srOnly">: {game.title}, opens in a new tab</span>
              </a>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}

export default GameStack;
