import { PRIVACY, PRIVACY_UPDATED } from "../content/privacy";
import { useTitle } from "../hooks/useTitle";
import styles from "./AboutPage.module.css";

function PrivacyPage() {
  useTitle("Privacy");
  return (
    <div className={`page ${styles.about}`}>
      <h1>Privacy</h1>
      <div className={styles.answers}>
        <p>Last updated {PRIVACY_UPDATED}.</p>
        {PRIVACY.map(({ title, text }) => (
          <div key={title}>
            <h2>{title}</h2>
            {text.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default PrivacyPage;
