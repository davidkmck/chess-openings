export function chooseCatalogMove(moves, counts = {}, random = Math.random) {
  if (!moves.length) throw new RangeError('Cannot choose from an empty move list.');
  const weights = moves.map((move) => {
    const count = Object.prototype.hasOwnProperty.call(counts, move.san) ? counts[move.san] : 0;
    if (!Number.isSafeInteger(count) || count < 0) throw new RangeError(`Invalid frequency for ${move.san}.`);
    return count + 1;
  });
  let choice = random() * weights.reduce((sum, weight) => sum + weight, 0);
  for (let i = 0; i < moves.length; i++) {
    choice -= weights[i];
    if (choice < 0) return moves[i];
  }
  throw new RangeError('Random value must be between 0 and 1.');
}
