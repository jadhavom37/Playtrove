import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  fetchMe,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from "../api";

const RETRY_DELAY_MS = 5000;
// Earlier versions kept the login here, where any script could read it.
const OLD_TOKEN_KEY = "gd_auth_token";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    localStorage.removeItem(OLD_TOKEN_KEY);
    let cancelled = false;
    let retryTimer;

    async function loadUser() {
      try {
        const data = await fetchMe();
        if (!cancelled) {
          // Someone may have logged in while this was on its way.
          setUser((current) => current || data.user);
          setBootstrapping(false);
        }
      } catch {
        if (!cancelled) {
          retryTimer = setTimeout(loadUser, RETRY_DELAY_MS);
        }
      }
    }

    loadUser();
    return () => {
      cancelled = true;
      clearTimeout(retryTimer);
    };
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await loginRequest(username, password);
    setUser(data.user);
  }, []);

  const register = useCallback(async (username, password) => {
    const data = await registerRequest(username, password);
    setUser(data.user);
  }, []);

  /** Only the server can remove the cookie, so this throws if it can't be reached. */
  const logout = useCallback(async () => {
    await logoutRequest();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, bootstrapping, login, register, logout }),
    [user, bootstrapping, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
