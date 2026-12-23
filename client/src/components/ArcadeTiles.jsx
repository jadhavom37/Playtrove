import { Link } from "react-router-dom";
import ArcadeArt from "../arcade/ArcadeArt";
import styles from "./ArcadeTiles.module.css";

function ArcadeTiles({ games }) {
  return (
    <ul className={styles.tiles}>
      {games.map((game) => (
        <li key={game.slug}>
          <ArcadeArt slug={game.slug} />
          <div>
            <h3>
              <Link to={`/arcade/${game.slug}`}>{game.title}</Link>
            </h3>
            <p>{game.blurb}</p>
            <p className={styles.players}>{game.players}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default ArcadeTiles;
