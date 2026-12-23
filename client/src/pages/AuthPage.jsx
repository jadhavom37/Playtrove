import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTitle } from "../hooks/useTitle";
import styles from "./AuthPage.module.css";

const COPY = {
  login: {
    title: "Welcome back",
    lead: "Log in to reach your saved games and reviews.",
    submit: "Log in",
    busy: "Logging in…",
    prompt: "New here?",
    other: { to: "/register", label: "Create an account" },
  },
  register: {
    title: "Create your account",
    lead: "Save games, review them, and build a library of your own.",
    submit: "Sign up",
    busy: "Creating account…",
    prompt: "Already have an account?",
    other: { to: "/login", label: "Log in" },
  },
};

function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const copy = COPY[mode];
  const { user, login, register } = useAuth();
  const { state } = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useTitle(copy.submit);

  // Also what sends people back to where they were after signing in.
  if (user) {
    return <Navigate to={state?.from || "/"} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await (isRegister ? register : login)(username.trim(), password);
    } catch (submitError) {
      setError(submitError.message);
      setLoading(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <h1>{copy.title}</h1>
      <p className={styles.lead}>{copy.lead}</p>
      <form className={styles.form} onSubmit={handleSubmit}>
        <label>
          Username
          <input
            className="field"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            minLength={isRegister ? 3 : undefined}
            maxLength={60}
            required
          />
        </label>
        <label>
          Password
          <input
            className="field"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={isRegister ? 8 : undefined}
            required
          />
          {isRegister ? <small>At least 8 characters</small> : null}
        </label>
        {error ? (
          <p className="errorText" role="alert">
            {error}
          </p>
        ) : null}
        <button className="btn btnPrimary" type="submit" disabled={loading}>
          {loading ? copy.busy : copy.submit}
        </button>
      </form>
      <p>
        {copy.prompt}{" "}
        <Link className="textLink" to={copy.other.to} state={state}>
          {copy.other.label}
        </Link>
      </p>
    </div>
  );
}

export default AuthPage;
