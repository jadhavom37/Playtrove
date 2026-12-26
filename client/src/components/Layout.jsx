import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { PROFILE } from "../content/profile";
import { useAuth } from "../context/AuthContext";
import { useLibrary } from "../context/LibraryContext";
import ErrorBoundary from "./ErrorBoundary";
import FloatingNav from "./FloatingNav";
import Icon from "./Icon";
import styles from "./Layout.module.css";

function SearchForm() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const current = pathname === "/browse" ? new URLSearchParams(search).get("q") || "" : "";
  const [value, setValue] = useState(current);

  useEffect(() => setValue(current), [current]);

  function handleSubmit(event) {
    event.preventDefault();
    const q = value.trim();
    navigate(q ? `/browse?${new URLSearchParams({ q })}` : "/browse");
  }

  return (
    <form className={styles.search} role="search" onSubmit={handleSubmit}>
      <input
        type="search"
        aria-label="Search games"
        placeholder="Search a game, studio or mood"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="submit" aria-label="Search" data-tip="Search" data-tip-side="end">
        <Icon name="search" />
      </button>
    </form>
  );
}

function Account() {
  const { user, logout, bootstrapping } = useAuth();
  const [failed, setFailed] = useState(false);
  const { pathname, search } = useLocation();

  if (bootstrapping) {
    return <div className={styles.account} />;
  }
  if (user) {
    return (
      <div className={styles.account}>
        <Link to="/account" className={styles.name} aria-label={`Your account, ${user.username}`}>
          {user.username}
        </Link>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setFailed(false);
            logout().catch(() => setFailed(true));
          }}
        >
          {failed ? "Try log out again" : "Log out"}
        </button>
      </div>
    );
  }
  const onAuthPage = pathname === "/login" || pathname === "/register";
  const state = onAuthPage ? undefined : { from: pathname + search };
  return (
    <div className={styles.account}>
      <Link to="/login" state={state} className={styles.navLink}>
        Log in
      </Link>
      <Link to="/register" state={state} className="btn btnPrimary">
        Sign up
      </Link>
    </div>
  );
}

function Layout() {
  const { pathname } = useLocation();
  const { message } = useLibrary();
  const header = useRef(null);
  // The homepage has its own look: styles/trove.css.
  const home = pathname === "/";

  // Pinned scenes start below the header, whose height depends on the screen.
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      const height = `${header.current.offsetHeight}px`;
      document.documentElement.style.setProperty("--header", height);
    });
    observer.observe(header.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would
    // mistake for a cleanup function.
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={home ? "trove" : undefined}>
      <a href="#main" className={styles.skip}>
        Skip to content
      </a>
      <header ref={header} className={home ? styles.floating : styles.header}>
        {home ? (
          <FloatingNav />
        ) : (
          <div className={styles.bar}>
            <Link to="/" className={styles.brand}>
              <img src="/favicon.svg" alt="" width="32" height="32" />
              Playtrove
            </Link>
            <nav className={styles.nav} aria-label="Main">
              <NavLink to="/browse" className={styles.navLink}>
                Browse
              </NavLink>
              <NavLink to="/arcade" className={styles.navLink}>
                Arcade
              </NavLink>
              <NavLink to="/guess" className={styles.navLink}>
                Guess
              </NavLink>
              <NavLink to="/library" className={styles.navLink}>
                Library
              </NavLink>
            </nav>
            <SearchForm />
            <Account />
          </div>
        )}
      </header>
      <main id="main" tabIndex={-1}>
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <footer className={styles.footer}>
        <p>
          Built by {PROFILE.name}. <Link to="/about">About Playtrove</Link>.{" "}
          <Link to="/privacy">Privacy</Link>. Playtrove is a directory made by a fan of games. Game names and artwork belong to their owners. Steam
          artwork is loaded from Steam, which is not affiliated with this site.
        </p>
      </footer>
      <div className={styles.toast} role="status" data-show={Boolean(message)}>
        {message}
      </div>
    </div>
  );
}

export default Layout;
