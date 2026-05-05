import { useEffect, useState } from "react";
import { fetchGames, searchGames } from "../api";
import SearchBar from "../components/SearchBar";
import GameCard from "../components/GameCard";
import TopRated from "../components/TopRated";
import HeaderNav from "../components/HeaderNav";
import styles from "./HomePage.module.css";

function HomePage() {
  const [games, setGames] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadGames() {
      try {
        setError("");
        const data = await fetchGames();
        setGames(data);
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    }
    loadGames();
  }, []);

  async function handleSearchSubmit(event) {
    event.preventDefault();

    try {
      setError("");
      if (!query.trim()) {
        const all = await fetchGames();
        setGames(all);
        return;
      }
      const results = await searchGames(query);
      setGames(results);
    } catch (searchError) {
      setError(searchError.message);
    }
  }

  return (
    <main className={styles.container}>
      <HeaderNav />
      <header className={styles.header}>
        <h1>Game Discovery & Review</h1>
        <p>Find your next favorite game and share your opinion.</p>
      </header>

      <SearchBar value={query} onChange={setQuery} onSubmit={handleSearchSubmit} />

      <TopRated games={games} />

      <section>
        <h2>All Games</h2>
        {loading ? <p>Loading games...</p> : null}
        {error ? <p className={styles.error}>{error}</p> : null}
        <div className={styles.grid}>
          {games.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>
    </main>
  );
}

export default HomePage;
