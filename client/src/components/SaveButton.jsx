import { useLibrary } from "../context/LibraryContext";
import Icon from "./Icon";
import styles from "./SaveButton.module.css";

function SaveButton({ game, compact = false }) {
  const { savedIds, toggleSaved } = useLibrary();
  const saved = savedIds.has(game.id);

  return (
    <button
      type="button"
      className={compact ? styles.compact : "btn"}
      aria-pressed={saved}
      data-tip={compact ? (saved ? "Remove" : "Save") : undefined}
      data-tip-side="left"
      aria-label={compact ? `Save ${game.title}` : undefined}
      onClick={() => toggleSaved(game)}
    >
      <Icon name="bookmark" filled={saved} size={compact ? 18 : 20} />
      {compact ? null : saved ? "Saved" : "Save"}
    </button>
  );
}

export default SaveButton;
