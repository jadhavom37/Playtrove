import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { fetchLibrary, saveGame, unsaveGame } from "../api";
import { useAuth } from "./AuthContext";

const LibraryContext = createContext(null);

/** Tracks which games are saved, so every card can show and toggle it. */
export function LibraryProvider({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [savedIds, setSavedIds] = useState(() => new Set());
  const [message, setMessage] = useState("");
  const userId = user?.id;

  useEffect(() => {
    setSavedIds(new Set());
    if (!userId) {
      return undefined;
    }
    let cancelled = false;
    fetchLibrary().then(
      (data) => !cancelled && setSavedIds(new Set(data.saved.map((game) => game.id))),
      () => !cancelled && setMessage("Your saved games couldn't be loaded.")
    );
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!message) {
      return undefined;
    }
    const timer = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  const toggleSaved = useCallback(
    async (game) => {
      if (!userId) {
        navigate("/login", { state: { from: location.pathname + location.search } });
        return;
      }
      const wasSaved = savedIds.has(game.id);
      const apply = (saved) =>
        setSavedIds((previous) => {
          const next = new Set(previous);
          if (saved) {
            next.add(game.id);
          } else {
            next.delete(game.id);
          }
          return next;
        });

      apply(!wasSaved);
      try {
        await (wasSaved ? unsaveGame : saveGame)(game.id);
        setMessage(wasSaved ? `Removed ${game.title}` : `Saved ${game.title} to your library`);
      } catch (error) {
        apply(wasSaved);
        setMessage(error.message);
      }
    },
    [userId, savedIds, navigate, location]
  );

  const value = useMemo(() => ({ savedIds, toggleSaved, message }), [savedIds, toggleSaved, message]);
  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error("useLibrary must be used within LibraryProvider");
  }
  return ctx;
}
