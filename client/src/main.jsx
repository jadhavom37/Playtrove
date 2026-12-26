import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import { AuthProvider } from "./context/AuthContext";
import { LibraryProvider } from "./context/LibraryContext";
import { readStored, writeStored } from "./lib/storage";
import "./styles/global.css";
import "./styles/cursor.css";
import "./styles/scroll.css";
import "./styles/trove.css";

// After an update is published, a page that was already open asks for files that
// no longer exist. Reload to get the new version, but not over and over.
const RELOAD_KEY = "playtrove_reloaded_at";
const RELOAD_GAP_MS = 60000;
window.addEventListener("vite:preloadError", () => {
  const last = Number(readStored(RELOAD_KEY, "sessionStorage"));
  // Without a note of the last reload, this could go on forever.
  if (
    Date.now() - last > RELOAD_GAP_MS &&
    writeStored(RELOAD_KEY, String(Date.now()), "sessionStorage")
  ) {
    window.location.reload();
  }
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <LibraryProvider>
            <App />
          </LibraryProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
