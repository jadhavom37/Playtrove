import styles from "./SearchBar.module.css";

function SearchBar({ value, onChange, onSubmit }) {
  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <input
        className={styles.input}
        type="text"
        placeholder="Search by game name or genre..."
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <button className={styles.button} type="submit">
        Search
      </button>
    </form>
  );
}

export default SearchBar;
