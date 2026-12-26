export function scorePractice(turnTimes, retries, hintedTurns) {
  const speed = turnTimes.reduce((sum, ms) => sum + Math.max(0, 1 - ms / 30000), 0) / turnTimes.length;
  return Math.round(Math.max(0, 700 + 300 * speed - 50 * retries - 12.5 * hintedTurns));
}

export function readProgress(value, variationIds, legacyMain = true) {
  if (Number.isSafeInteger(value) && value >= 0) {
    return { finishes: value, bestScore: null, masteredVariations: [], mastered: false };
  }
  const masteredVariations = Array.isArray(value?.masteredVariations)
    ? [...new Set(value.masteredVariations.filter((id) => variationIds.includes(id)))]
    : value?.mastered === true && legacyMain && variationIds.includes('main') ? ['main'] : [];
  return {
    finishes: Number.isSafeInteger(value?.finishes) && value.finishes >= 0 ? value.finishes : 0,
    bestScore: Number.isInteger(value?.bestScore) && value.bestScore >= 0 && value.bestScore <= 1000 ? value.bestScore : null,
    masteredVariations,
    mastered: variationIds.length > 0 && variationIds.every((id) => masteredVariations.includes(id))
  };
}

export function recordPractice(value, score, retries, variationId, variationIds, legacyMain = true) {
  const previous = readProgress(value, variationIds, legacyMain);
  const masteredVariations = [...previous.masteredVariations];
  if (retries === 0 && !masteredVariations.includes(variationId)) masteredVariations.push(variationId);
  return {
    finishes: previous.finishes + 1,
    bestScore: previous.bestScore === null ? score : Math.max(previous.bestScore, score),
    masteredVariations
  };
}
