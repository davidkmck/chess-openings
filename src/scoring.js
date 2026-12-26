export function scorePractice(turnTimes, retries, hintedTurns) {
  const speed = turnTimes.reduce((sum, ms) => sum + Math.max(0, 1 - ms / 30000), 0) / turnTimes.length;
  return Math.round(Math.max(0, 700 + 300 * speed - 50 * retries - 50 * hintedTurns));
}

export function readProgress(value) {
  if (Number.isSafeInteger(value) && value >= 0) {
    return { finishes: value, bestScore: null, mastered: false };
  }
  return {
    finishes: Number.isSafeInteger(value?.finishes) && value.finishes >= 0 ? value.finishes : 0,
    bestScore: Number.isInteger(value?.bestScore) && value.bestScore >= 0 && value.bestScore <= 1000 ? value.bestScore : null,
    mastered: value?.mastered === true
  };
}

export function recordPractice(value, score, retries) {
  const previous = readProgress(value);
  return {
    finishes: previous.finishes + 1,
    bestScore: previous.bestScore === null ? score : Math.max(previous.bestScore, score),
    mastered: previous.mastered || retries === 0
  };
}
