import { Link } from "react-router-dom";
import { STUDIO } from "../content/profile";
import { playLabel } from "../lib/links";
import Cover from "./Cover";
import Icon from "./Icon";
import styles from "./PartnerStudio.module.css";

const SHOTS = 3;

function PartnerStudio({ games }) {
  return (
    <div className={styles.studio}>
      <div className={styles.intro}>
        <h2 className="heading-3">In partnership with {STUDIO.name}</h2>
        <p>{STUDIO.text}</p>
        <a className="btn" href={STUDIO.url} target="_blank" rel="noreferrer">
          Studio page on Google Play
          <Icon name="external" size={16} />
        </a>
      </div>
      <ul className={styles.games}>
        {games.map((game) => (
          <li key={game.id}>
            <div className={styles.art}>
              {(game.screenshots.length ? game.screenshots : [game.cover_image_url])
                .slice(0, SHOTS)
                .map((url) => (
                  <Cover key={url} game={{ ...game, cover_image_url: url }} />
                ))}
            </div>
            <div className={styles.copy}>
              <h3 className="heading-5">
                <Link to={`/games/${game.id}`}>{game.title}</Link>
              </h3>
              <p>{game.description}</p>
              {game.game_url ? (
                <a className="btn" href={game.game_url} target="_blank" rel="noreferrer">
                  {playLabel(game.game_url)}
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PartnerStudio;
