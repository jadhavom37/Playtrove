import { useState } from "react";
import styles from "./RecoveryCode.module.css";

/** Shows a new recovery code, which can't be looked up again later. */
function RecoveryCode({ code, onDone }) {
  const [copied, setCopied] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied("Copied");
    } catch {
      setCopied("Select the code and copy it yourself");
    }
  }

  return (
    <div className={styles.panel}>
      <p>
        This code is the only way back in if you forget your password. Save it somewhere safe: we
        can't show it again.
      </p>
      <code className={styles.code}>{code}</code>
      <div className={styles.actions}>
        <button type="button" className="btn" onClick={copy}>
          Copy code
        </button>
        <button type="button" className="btn btnPrimary" onClick={onDone}>
          I've saved it
        </button>
        <span role="status">{copied}</span>
      </div>
    </div>
  );
}

export default RecoveryCode;
