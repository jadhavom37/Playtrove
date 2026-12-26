import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Field from "../components/Field";
import RecoveryCode from "../components/RecoveryCode";
import { useAuth } from "../context/AuthContext";
import { useTitle } from "../hooks/useTitle";
import { checkForm } from "../lib/formCheck";
import styles from "./AuthPage.module.css";

function RecoverPage() {
  useTitle("Reset your password");
  const { recover } = useAuth();
  const navigate = useNavigate();
  const [newCode, setNewCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading || !checkForm(event.currentTarget)) {
      return;
    }
    const values = new FormData(event.currentTarget);
    setError("");
    setLoading(true);
    try {
      setNewCode(
        await recover(values.get("username").trim(), values.get("code").trim(), values.get("password"))
      );
    } catch (submitError) {
      setError(submitError.message);
      setLoading(false);
    }
  }

  if (newCode) {
    return (
      <div className={styles.wrap}>
        <h1>Your password is changed</h1>
        <p className={styles.lead}>You're logged in, and here is your next recovery code.</p>
        <RecoveryCode code={newCode} onDone={() => navigate("/", { replace: true })} />
      </div>
    );
  }
  return (
    <div className={styles.wrap}>
      <h1>Reset your password</h1>
      <p className={styles.lead}>
        Use the recovery code you saved when you signed up. This logs you out on every other device.
      </p>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <Field label="Username" name="username" autoComplete="username" maxLength={60} required />
        <Field label="Recovery code" name="code" autoComplete="off" maxLength={60} required />
        <Field
          label="New password"
          hint="At least 8 characters"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        {error ? (
          <p className="errorText" role="alert">
            {error}
          </p>
        ) : null}
        <button className="btn btnPrimary" type="submit" aria-disabled={loading}>
          {loading ? "Changing password…" : "Change password"}
        </button>
      </form>
      <p>
        Remembered it?{" "}
        <Link className="textLink" to="/login">
          Log in
        </Link>
      </p>
    </div>
  );
}

export default RecoverPage;
