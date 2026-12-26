import { Chess } from './vendor/chess.js';
import { findBestMove } from './engine.js';

self.addEventListener('message', (event) => {
  try {
    const game = new Chess();
    for (const move of event.data.history) game.move(move);
    const move = findBestMove(game, event.data.depth);
    self.postMessage({ move: move ? { from: move.from, to: move.to, promotion: move.promotion } : null });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
});
