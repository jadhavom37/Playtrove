import { useState } from "react";
import styles from "./Cover.module.css";

const PLATES = ["#c4502b", "#2f7f79", "#8a5a9e", "#b8862b", "#3f6fa8", "#a8435f"];

/** Box art, or a coloured title plate when there is no image or it won't load. */
function Cover({ game, eager = false }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const url = game.cover_image_url;

  if (!url || failedUrl === url) {
    return (
      <span
        className={styles.plate}
        style={{ backgroundColor: PLATES[game.title.length % PLATES.length] }}
        aria-hidden="true"
      >
        {game.title}
      </span>
    );
  }
  return (
    <img
      className={styles.image}
      src={url}
      alt=""
      loading={eager ? "eager" : "lazy"}
      onError={() => setFailedUrl(url)}
    />
  );
}

export default Cover;
