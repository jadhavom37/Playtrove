import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { createRecoveryCode } from "../api";
import Field from "../components/Field";
import RecoveryCode from "../components/RecoveryCode";
import { useAuth } from "../context/AuthContext";
import { useConfirm } from "../hooks/useConfirm";
import { useTitle } from "../hooks/useTitle";
import { checkForm } from "../lib/formCheck";
import styles from "./AccountPage.module.css";

/** Asks for the password before running `onConfirm(password)`. */
function PasswordForm({ label, busy, danger = false, onConfirm }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading || !checkForm(event.currentTarget)) {
      return;
    }
    setError("");
    setLoading(true);
    try {
      await onConfirm(password);
    } catch (submitError) {
      setError(submitError.message);
      setLoading(false);
    }
  }

  return (
    <form className={styles.form} noValidate onSubmit={handleSubmit}>
      <Field
        label="Your password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
      />
      {error ? (
        <p className="errorText" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" className={danger ? `btn ${styles.danger}` : "btn"} aria-disabled={loading}>
        {loading ? busy : label}
      </button>
    </form>
  );
}

function AccountPage() {
  useTitle("Your account");
  const { user, bootstrapping, deleteAccount } = useAuth();
  const [deleting, setDeleting] = useState(false);
  const [code, setCode] = useState("");
  const [ask, dialog] = useConfirm();

  if (!user && !bootstrapping) {
    return deleting ? (
      <Navigate to="/" replace />
    ) : (
      <Navigate to="/login" replace state={{ from: "/account" }} />
    );
  }
  if (!user) {
    return (
      <div className="page" role="status">
        Loading your account…
      </div>
    );
  }

  return (
    <div className={`page ${styles.account}`}>
      <div>
        <h1>Your account</h1>
        <p className={styles.lead}>
          You're logged in as <strong>{user.username}</strong>.
        </p>
        {user.is_admin ? (
          <p>
            <Link className="textLink" to="/moderation">
              Check reported reviews
            </Link>
          </p>
        ) : null}
      </div>
      <section>
        <h2>Recovery code</h2>
        {code ? (
          <RecoveryCode code={code} onDone={() => setCode("")} />
        ) : (
          <>
            <p>
              You need this code to get back in if you forget your password. Making a new one stops
              the old one from working.
            </p>
            <PasswordForm
              label="Make a new code"
              busy="Making a code…"
              onConfirm={async (password) => setCode((await createRecoveryCode(password)).recovery_code)}
            />
          </>
        )}
      </section>
      <section>
        <h2>Delete account</h2>
        <p>
          This deletes your account, reviews and saved games straight away. It can't be undone.
        </p>
        <PasswordForm
          label="Delete my account"
          busy="Deleting…"
          danger
          onConfirm={async (password) => {
            const sure = await ask({
              title: `Delete the account “${user.username}”?`,
              text: "Your reviews and saved games are deleted too. This can't be undone.",
              action: "Delete account",
            });
            if (!sure) {
              throw new Error("Nothing was deleted.");
            }
            setDeleting(true);
            await deleteAccount(password);
          }}
        />
      </section>
      {dialog}
    </div>
  );
}

export default AccountPage;
