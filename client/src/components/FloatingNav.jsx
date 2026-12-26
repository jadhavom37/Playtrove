import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import styles from "./FloatingNav.module.css";

const LINKS = [
  ["/browse", "Browse"],
  ["/arcade", "Arcade"],
  ["/guess", "Guess"],
  ["/library", "Library"],
];

function Account() {
  const { user, logout, bootstrapping } = useAuth();
  const [failed, setFailed] = useState(false);

  if (bootstrapping) {
    return null;
  }
  if (!user) {
    return (
      <Link to="/login" state={{ from: "/" }}>
        Log in
      </Link>
    );
  }
  return (
    <>
      <Link to="/account" className={styles.name} aria-label={`Your account, ${user.username}`}>
        {user.username}
      </Link>
      <button
        type="button"
        onClick={() => {
          setFailed(false);
          logout().catch(() => setFailed(true));
        }}
      >
        {failed ? "Try log out again" : "Log out"}
      </button>
    </>
  );
}

/** The homepage's menu: a small floating bar, and a full page on phones. */
function FloatingNav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const behind = document.querySelectorAll("main, footer");
    const wide = window.matchMedia("(min-width: 768px)");
    const close = () => setOpen(false);
    function handleKey(event) {
      if (event.key === "Escape") {
        close();
        toggle.current.focus();
      }
    }
    // The page behind the menu neither scrolls nor takes the keyboard.
    behind.forEach((part) => (part.inert = true));
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    wide.addEventListener("change", close);
    return () => {
      behind.forEach((part) => (part.inert = false));
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", handleKey);
      wide.removeEventListener("change", close);
    };
  }, [open]);

  return (
    <>
      <div className={styles.bar}>
        <Link to="/" className={styles.brand} aria-current="page" onClick={() => window.scrollTo(0, 0)}>
          <img src="/favicon.svg" alt="" width="24" height="24" />
          Playtrove
        </Link>
        <nav className={styles.links} aria-label="Main">
          {LINKS.map(([to, label]) => (
            <Link key={to} to={to}>
              {label}
            </Link>
          ))}
          <Account />
        </nav>
        <button
          ref={toggle}
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          <i />
          <i />
        </button>
      </div>
      <nav id="menu" className={styles.menu} data-open={open} aria-label="Menu">
        {LINKS.map(([to, label]) => (
          <Link key={to} to={to}>
            {label}
          </Link>
        ))}
        <Account />
      </nav>
    </>
  );
}

export default FloatingNav;
