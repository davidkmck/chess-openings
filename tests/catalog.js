import { Chess } from '../src/vendor/chess.js';
import { buildCatalog, identifyPosition, positionKey } from '../src/catalog-builder.js';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  const response = await fetch('../data/positions.json');
  if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
  const catalog = await response.json();
  assert(Object.keys(catalog).length > 1000, 'Catalog should include a broad range of positions');

  const italian = new Chess();
  for (const move of ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']) italian.move(move);
  const named = identifyPosition(catalog, italian);
  assert(named.matched && named.name?.name.includes('Italian'), 'Italian Game should be recognized');

  const first = new Chess();
  const transposed = new Chess();
  for (const move of ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']) first.move(move);
  for (const move of ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'd5']) transposed.move(move);
  assert(positionKey(first) === positionKey(transposed), 'Equivalent move orders must reach the same key');
  assert(identifyPosition(catalog, transposed).name?.name === identifyPosition(catalog, first).name?.name,
    'Transpositions should identify the same opening');

  const tiny = buildCatalog(['eco\tname\tpgn\nC20\tKing Pawn\t1. e4 e5']);
  const game = new Chess();
  game.move('e4');
  assert(identifyPosition(tiny, game).matched, 'A catalogued prefix should match');
  game.move('e5');
  const match = identifyPosition(tiny, game);
  assert(match.name?.name === 'King Pawn' && !match.hasNext, 'A named endpoint should be identified');
  game.move('Nf3');
  const departed = identifyPosition(tiny, game, match.name);
  assert(!departed.matched && departed.name?.name === 'King Pawn', 'A departure should retain the last identified name');
  game.undo();
  assert(identifyPosition(tiny, game).matched, 'Undo should restore the catalogued position');

  document.querySelector('#result').textContent = 'PASS';
} catch (error) {
  document.querySelector('#result').textContent = `FAIL: ${error.message}`;
  console.error(error);
}
