import GameCard from "./GameCard";
import styles from "./GameGrid.module.css";

function GameGrid({ games }) {
  return (
    <ul className={styles.grid}>
      {games.map((game) => (
        <li key={game.id}>
          <GameCard game={game} />
        </li>
      ))}
    </ul>
  );
}

export default GameGrid;
