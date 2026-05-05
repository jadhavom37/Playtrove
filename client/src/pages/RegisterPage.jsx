import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import HeaderNav from "../components/HeaderNav";
import styles from "./AuthPage.module.css";

function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(username.trim(), password);
      navigate("/");
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.container}>
      <HeaderNav />
      <h1>Create account</h1>
      <p className={styles.lead}>Pick a username and password (min 8 characters).</p>

      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.label}>
          Username
          <input
            className={styles.input}
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            minLength={3}
            maxLength={60}
            required
          />
        </label>
        <label className={styles.label}>
          Password
          <input
            className={styles.input}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />
        </label>
        {error ? <p className={styles.error}>{error}</p> : null}
        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? "Creating…" : "Create account"}
        </button>
      </form>

      <p className={styles.footer}>
        Already registered?{" "}
        <Link to="/login" className={styles.inlineLink}>
          Log in
        </Link>
      </p>
    </main>
  );
}

export default RegisterPage;
