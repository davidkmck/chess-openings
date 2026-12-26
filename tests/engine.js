import { Chess } from '../src/vendor/chess.js';
import { findBestMove } from '../src/engine.js';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  for (const depth of [1, 2]) {
    for (const fen of ['7k/8/5KQ1/8/8/8/8/8 w - - 0 1', '8/8/8/8/8/5kq1/8/7K b - - 0 1']) {
      const game = new Chess(fen);
      const original = game.fen();
      const move = findBestMove(game, depth);
      assert(game.fen() === original && game.history().length === 0, 'Search must not change the game');
      game.move(move);
      assert(game.isCheckmate(), `Depth ${depth} should find an immediate checkmate`);
      assert(findBestMove(game, depth) === null, 'A finished game has no move');
    }
  }
  const normal = new Chess();
  const chosen = findBestMove(normal, 2);
  assert(normal.moves({ verbose: true }).some((move) => move.from === chosen.from && move.to === chosen.to && move.promotion === chosen.promotion), 'The engine must choose a legal move');
  let rejected = false;
  try {
    findBestMove(normal, 3);
  } catch (error) {
    rejected = error instanceof RangeError;
  }
  assert(rejected, 'The engine must reject depth outside the supported range');
  document.querySelector('#result').textContent = 'PASS';
} catch (error) {
  document.querySelector('#result').textContent = `FAIL: ${error.message}`;
  console.error(error);
}
