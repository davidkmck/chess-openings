export function scorePractice(turnTimes, retries, hintedTurns) {
  const speed = turnTimes.reduce((sum, ms) => sum + Math.max(0, 1 - ms / 30000), 0) / turnTimes.length;
  return Math.round(Math.max(0, 700 + 300 * speed - 50 * retries - 12.5 * hintedTurns));
}

export function readProgress(value, variationIds, legacyMain = true) {
  if (Number.isSafeInteger(value) && value >= 0) {
    return { finishes: value, bestScore: null, masteredVariations: [], unassistedVariations: [], mastery: null };
  }
  const masteredVariations = Array.isArray(value?.masteredVariations)
    ? [...new Set(value.masteredVariations.filter((id) => variationIds.includes(id)))]
    : value?.mastered === true && legacyMain && variationIds.includes('main') ? ['main'] : [];
  const unassistedVariations = Array.isArray(value?.unassistedVariations)
    ? [...new Set(value.unassistedVariations.filter((id) => masteredVariations.includes(id)))]
    : [];
  const allMastered = variationIds.length > 0 && variationIds.every((id) => masteredVariations.includes(id));
  return {
    finishes: Number.isSafeInteger(value?.finishes) && value.finishes >= 0 ? value.finishes : 0,
    bestScore: Number.isInteger(value?.bestScore) && value.bestScore >= 0 && value.bestScore <= 1000 ? value.bestScore : null,
    masteredVariations,
    unassistedVariations,
    mastery: allMastered ? (variationIds.every((id) => unassistedVariations.includes(id)) ? 'full' : 'half') : null
  };
}

export function recordPractice(value, score, retries, hintedTurns, variationId, variationIds, legacyMain = true) {
  const previous = readProgress(value, variationIds, legacyMain);
  const masteredVariations = [...previous.masteredVariations];
  const unassistedVariations = [...previous.unassistedVariations];
  if (retries === 0) {
    if (!masteredVariations.includes(variationId)) masteredVariations.push(variationId);
    if (hintedTurns === 0 && !unassistedVariations.includes(variationId)) unassistedVariations.push(variationId);
  }
  return {
    finishes: previous.finishes + 1,
    bestScore: previous.bestScore === null ? score : Math.max(previous.bestScore, score),
    masteredVariations,
    unassistedVariations
  };
}
