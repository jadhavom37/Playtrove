import ArcadeTiles from "../components/ArcadeTiles";
import { ARCADE_GAMES } from "../arcade/registry";
import { useTitle } from "../hooks/useTitle";
import styles from "./ArcadePage.module.css";

function ArcadePage() {
  useTitle("Arcade: free browser games");
  return (
    <div className="page">
      <h1>Arcade</h1>
      <p className={styles.lead}>
        {ARCADE_GAMES.length} games built into Playtrove. No download and no account needed.
      </p>
      <ArcadeTiles games={ARCADE_GAMES} />
    </div>
  );
}

export default ArcadePage;
