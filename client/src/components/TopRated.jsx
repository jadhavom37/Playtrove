import GameCard from "./GameCard";
import styles from "./TopRated.module.css";

function TopRated({ games }) {
  const topGames = [...games]
    .sort((a, b) => Number(b.average_rating) - Number(a.average_rating))
    .slice(0, 3);

  if (!topGames.length) {
    return null;
  }

  return (
    <section className={styles.section}>
      <h2>Top Rated</h2>
      <div className={styles.grid}>
        {topGames.map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </div>
    </section>
  );
}

export default TopRated;
