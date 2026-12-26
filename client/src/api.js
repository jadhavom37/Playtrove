// The published site and its API share one address.
export const API_URL =
  import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:5000" : "");

async function request(path, { method = "GET", body } = {}) {
  const headers = {};
  if (body) {
    headers["Content-Type"] = "application/json";
  }

  let response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      // Sends the login cookie, which scripts can't read.
      credentials: "include",
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach the server. Check that it's running and try again.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "Request failed");
    error.status = response.status;
    throw error;
  }
  return data;
}

function queryString(params) {
  const entries = Object.entries(params).filter(([, value]) => value);
  return entries.length ? `?${new URLSearchParams(entries)}` : "";
}

export const login = (username, password) =>
  request("/auth/login", { method: "POST", body: { username, password } });
export const register = (username, password) =>
  request("/auth/register", { method: "POST", body: { username, password } });
export const recover = (username, code, password) =>
  request("/auth/recover", { method: "POST", body: { username, code, password } });
export const createRecoveryCode = (password) =>
  request("/auth/recovery-code", { method: "POST", body: { password } });
export const deleteAccount = (password) =>
  request("/auth/account", { method: "DELETE", body: { password } });
export const logout = () => request("/auth/logout", { method: "POST" });
export const fetchMe = () => request("/auth/me");

/** params: q, genre, tag, developer, playable, sort, page, limit */
export const fetchGames = (params = {}) => request(`/games${queryString(params)}`);
export const fetchGameOfTheDay = () => request("/games/today");
export const fetchPuzzle = () => request("/guess");
export const checkGuesses = (day, guesses) =>
  request("/guess", { method: "POST", body: { day, guesses } });
export const fetchGenres = () => request("/games/genres");
export const fetchRandomGames = (params) => request(`/games/random${queryString(params)}`);
/** A cover sent through our own server, for hosts that keep theirs out of WebGL. */
export const coverPassThrough = (id) => `${API_URL}/api/games/${id}/cover`;
export const fetchGameById = (id) => request(`/games/${id}`);

export const submitReview = (body) => request("/reviews", { method: "POST", body });
export const updateReview = (id, body) =>
  request(`/reviews/${id}`, { method: "PUT", body });
export const deleteReview = (id) => request(`/reviews/${id}`, { method: "DELETE" });

export const reportReview = (id, reason) =>
  request(`/reviews/${id}/report`, { method: "POST", body: { reason } });

export const fetchReports = () => request("/moderation");
export const removeReview = (id) => request(`/moderation/${id}/review`, { method: "DELETE" });
export const dismissReports = (id) => request(`/moderation/${id}/reports`, { method: "DELETE" });

export const fetchLibrary = () => request("/library");
export const saveGame = (id) => request(`/library/${id}`, { method: "PUT" });
export const unsaveGame = (id) => request(`/library/${id}`, { method: "DELETE" });
