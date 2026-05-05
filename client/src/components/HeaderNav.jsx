import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import styles from "./HeaderNav.module.css";

function HeaderNav() {
  const { user, logout, bootstrapping } = useAuth();

  return (
    <nav className={styles.nav} aria-label="Account">
      <Link to="/" className={styles.brand}>
        Browse games
      </Link>
      <div className={styles.actions}>
        {bootstrapping ? (
          <span className={styles.muted}>…</span>
        ) : user ? (
          <>
            <span className={styles.user}>Hi, {user.username}</span>
            <button type="button" className={styles.logout} onClick={logout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className={styles.link}>
              Log in
            </Link>
            <Link to="/register" className={styles.cta}>
              Sign up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default HeaderNav;
