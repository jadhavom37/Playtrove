const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function parseJson(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

export async function login(username, password) {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return parseJson(response);
}

export async function register(username, password) {
  const response = await fetch(`${API_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return parseJson(response);
}

export async function fetchMe(token) {
  const response = await fetch(`${API_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(response);
}

export async function fetchGames() {
  const response = await fetch(`${API_URL}/api/games`);
  if (!response.ok) {
    throw new Error("Failed to fetch games");
  }
  return response.json();
}

export async function searchGames(query) {
  const response = await fetch(
    `${API_URL}/api/games/search?q=${encodeURIComponent(query)}`
  );
  if (!response.ok) {
    throw new Error("Failed to search games");
  }
  return response.json();
}

export async function fetchGameById(id) {
  const response = await fetch(`${API_URL}/api/games/${id}`);
  if (!response.ok) {
    throw new Error("Failed to fetch game details");
  }
  return response.json();
}

export async function submitReview(payload, token) {
  if (!token) {
    throw new Error("You must be logged in to submit a review");
  }

  const response = await fetch(`${API_URL}/api/reviews`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  return parseJson(response);
}
