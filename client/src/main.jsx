import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { LibraryProvider } from "./context/LibraryContext";
import "./styles/global.css";
import "./styles/cursor.css";
import "./styles/scroll.css";

// After an update is published, a page that was already open asks for files that
// no longer exist. Reload to get the new version, but not over and over.
const RELOAD_KEY = "playtrove_reloaded_at";
const RELOAD_GAP_MS = 60000;
window.addEventListener("vite:preloadError", () => {
  if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY)) > RELOAD_GAP_MS) {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    window.location.reload();
  }
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LibraryProvider>
          <App />
        </LibraryProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
