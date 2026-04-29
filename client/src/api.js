const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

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

export async function submitReview(payload) {
  const response = await fetch(`${API_URL}/api/reviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Failed to submit review");
  }
  return data;
}
