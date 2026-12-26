const values = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const mate = 100000;

function evaluate(game, side) {
  let score = 0;
  for (const [rank, row] of game.board().entries()) {
    for (const [file, piece] of row.entries()) {
      if (!piece) continue;
      const center = 7 - Math.abs(3.5 - file) - Math.abs(3.5 - rank);
      const advance = piece.color === 'w' ? 6 - rank : rank - 1;
      const positional = piece.type === 'p' ? advance * 5 + center * 3
        : piece.type === 'n' || piece.type === 'b' ? center * 4 : 0;
      score += (piece.color === side ? 1 : -1) * (values[piece.type] + positional);
    }
  }
  return score;
}

function search(game, depth, alpha, beta, side) {
  if (game.isCheckmate()) return game.turn() === side ? -mate - depth : mate + depth;
  if (game.isDraw()) return 0;
  if (depth === 0) return evaluate(game, side);
  const maximizing = game.turn() === side;
  let best = maximizing ? -Infinity : Infinity;
  for (const move of game.moves({ verbose: true })) {
    game.move(move);
    const score = search(game, depth - 1, alpha, beta, side);
    game.undo();
    best = maximizing ? Math.max(best, score) : Math.min(best, score);
    if (maximizing) alpha = Math.max(alpha, best);
    else beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

export function findBestMove(game, depth) {
  if (!Number.isInteger(depth) || depth < 1 || depth > 2) throw new RangeError('Engine depth must be 1 or 2.');
  if (game.isGameOver()) return null;
  const side = game.turn();
  let best = null;
  let bestScore = -Infinity;
  for (const move of game.moves({ verbose: true })) {
    game.move(move);
    const score = search(game, depth - 1, bestScore, Infinity, side);
    game.undo();
    if (score > bestScore) {
      bestScore = score;
      best = move;
    }
  }
  return best;
}
