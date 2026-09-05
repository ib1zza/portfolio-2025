export const HIGH_SCORE_KEY = "portfolio-2025-space-invaders-high-score";

export const readHighScore = () => {
  if (typeof window === "undefined") return 0;

  const stored = window.localStorage.getItem(HIGH_SCORE_KEY);
  const parsed = Number.parseInt(stored ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

export const writeHighScore = (score: number) => {
  if (typeof window === "undefined") return score;

  const nextScore = Math.max(0, Math.floor(score));
  window.localStorage.setItem(HIGH_SCORE_KEY, String(nextScore));
  return nextScore;
};

export const recordHighScore = (score: number, currentHighScore = readHighScore()) => {
  if (score <= currentHighScore) return currentHighScore;

  return writeHighScore(score);
};
