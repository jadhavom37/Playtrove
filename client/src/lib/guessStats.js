import { readStored, writeStored } from "./storage.js";

const PROGRESS_KEY = "playtrove_guess";
const STATS_KEY = "playtrove_guess_stats";
const DAY_MS = 24 * 60 * 60 * 1000;
const NO_STATS = { played: 0, won: 0, streak: 0, best: 0, lastDay: null };

function read(key, fallback) {
  try {
    return JSON.parse(readStored(key)) || fallback;
  } catch {
    return fallback;
  }
}

/** Game ids guessed so far on `day`. */
export function loadGuesses(day) {
  const saved = read(PROGRESS_KEY, {});
  return saved.day === day && Array.isArray(saved.guesses) ? saved.guesses : [];
}

export function saveGuesses(day, guesses) {
  writeStored(PROGRESS_KEY, JSON.stringify({ day, guesses }));
}

export const loadStats = () => ({ ...NO_STATS, ...read(STATS_KEY, {}) });

/** Stats after finishing the puzzle for `day` (YYYY-MM-DD). Counts each day once. */
export function addResult(stats, day, solved) {
  if (stats.lastDay === day) {
    return stats;
  }
  const isNextDay = stats.lastDay && Date.parse(day) - Date.parse(stats.lastDay) === DAY_MS;
  const streak = solved ? (isNextDay ? stats.streak : 0) + 1 : 0;
  return {
    played: stats.played + 1,
    won: stats.won + (solved ? 1 : 0),
    streak,
    best: Math.max(stats.best, streak),
    lastDay: day,
  };
}

export function recordResult(day, solved) {
  const stats = addResult(loadStats(), day, solved);
  writeStored(STATS_KEY, JSON.stringify(stats));
  return stats;
}

/** Spoiler-free text to share: one square per guess. */
export function shareText(number, results, solved, maxGuesses) {
  const squares = results
    .map((result) => (result.correct ? "🟩" : result.genre.match || result.shared_tags.length ? "🟨" : "⬛"))
    .join("");
  return `Playtrove Guess the Game #${number} ${solved ? results.length : "X"}/${maxGuesses}\n${squares}`;
}
