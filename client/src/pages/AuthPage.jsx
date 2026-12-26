import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import Field from "../components/Field";
import RecoveryCode from "../components/RecoveryCode";
import { useAuth } from "../context/AuthContext";
import { useTitle } from "../hooks/useTitle";
import { checkForm } from "../lib/formCheck";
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
  const [code, setCode] = useState("");
  useTitle(copy.submit);

  if (code) {
    return (
      <div className={styles.wrap}>
        <h1>Welcome to Playtrove</h1>
        <p className={styles.lead}>One last thing before you start: your recovery code.</p>
        <RecoveryCode code={code} onDone={() => setCode("")} />
      </div>
    );
  }
  // Also what sends people back to where they were after signing in. Someone who
  // is signing up right now has to see their recovery code first.
  if (user && !(isRegister && loading)) {
    return <Navigate to={state?.from || "/"} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading || !checkForm(event.currentTarget)) {
      return;
    }
    setError("");
    setLoading(true);
    try {
      if (isRegister) {
        setCode(await register(username.trim(), password));
        setLoading(false);
      } else {
        await login(username.trim(), password);
      }
    } catch (submitError) {
      setError(submitError.message);
      setLoading(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <h1>{copy.title}</h1>
      <p className={styles.lead}>{copy.lead}</p>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <Field
          label="Username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          minLength={isRegister ? 3 : undefined}
          maxLength={60}
          required
        />
        <Field
          label="Password"
          hint={isRegister ? "At least 8 characters" : undefined}
          type="password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={isRegister ? 8 : undefined}
          required
        />
        {error ? (
          <p className="errorText" role="alert">
            {error}
          </p>
        ) : null}
        <button className="btn btnPrimary" type="submit" aria-disabled={loading}>
          {loading ? copy.busy : copy.submit}
        </button>
      </form>
      <p>
        {copy.prompt}{" "}
        <Link className="textLink" to={copy.other.to} state={state}>
          {copy.other.label}
        </Link>
      </p>
      {isRegister ? (
        <p className={styles.lead}>
          See what we store on the{" "}
          <Link className="textLink" to="/privacy">
            privacy page
          </Link>
          .
        </p>
      ) : (
        <p className={styles.lead}>
          <Link className="textLink" to="/recover">
            Forgot your password?
          </Link>
        </p>
      )}
    </div>
  );
}

export default AuthPage;
