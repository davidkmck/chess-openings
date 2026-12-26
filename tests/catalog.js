import { Chess } from '../src/vendor/chess.js';
import { buildCatalog, catalogMoves, identifyPosition, positionKey } from '../src/catalog-builder.js';
import { chooseCatalogMove } from '../src/opening-frequency.js';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  const response = await fetch('../data/positions.json');
  if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
  const catalog = await response.json();
  assert(Object.keys(catalog).length > 1000, 'Catalog should include a broad range of positions');
  const frequencyResponse = await fetch('../data/opening-frequencies.json');
  if (!frequencyResponse.ok) throw new Error(`Frequency request failed: ${frequencyResponse.status}`);
  const frequencies = await frequencyResponse.json();
  assert(frequencies.counts.start.e4 > frequencies.counts.start.d4, 'Sample should favor e4 over d4');
  const choices = [{ san: 'e4' }, { san: 'd4' }, { san: 'a3' }];
  const weights = { e4: 8, d4: 1 };
  assert(chooseCatalogMove(choices, weights, () => 0.749).san === 'e4', 'Common moves should receive their share of the weighted range');
  assert(chooseCatalogMove(choices, weights, () => 0.75).san === 'd4', 'A less common move should remain possible');
  assert(chooseCatalogMove(choices, weights, () => 0.999).san === 'a3', 'A move absent from the sample should remain possible');
  assert(chooseCatalogMove(choices, undefined, () => 0.5).san === 'd4', 'Missing position data should give equal odds');
  const afterE4 = new Chess();
  afterE4.move('e4');
  const defenses = catalogMoves(catalog, afterE4);
  assert(chooseCatalogMove(defenses, frequencies.counts.e4, () => 0.2).san === 'c5', 'Sampled Sicilian Defense should be selectable');
  assert(chooseCatalogMove(defenses, frequencies.counts.e4, () => 0.8).san === 'e5', 'Sampled open-game response should be selectable');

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
  assert(catalogMoves(tiny, game).map((move) => move.san).join() === 'e4', 'Starting hints should contain catalogued moves only');
  game.move('e4');
  assert(identifyPosition(tiny, game).matched, 'A catalogued prefix should match');
  assert(catalogMoves(tiny, game).map((move) => move.san).join() === 'e5', 'Hints should follow the current position');
  game.move('e5');
  const match = identifyPosition(tiny, game);
  assert(match.name?.name === 'King Pawn' && !match.hasNext, 'A named endpoint should be identified');
  assert(catalogMoves(tiny, game).length === 0, 'Catalogued endpoints should have no next moves');
  game.move('Nf3');
  const departed = identifyPosition(tiny, game, match.name);
  assert(!departed.matched && departed.name?.name === 'King Pawn', 'A departure should retain the last identified name');
  assert(catalogMoves(tiny, game).length === 0, 'Uncatalogued positions should have no hints');
  game.undo();
  assert(identifyPosition(tiny, game).matched, 'Undo should restore the catalogued position');

  const transpositions = buildCatalog([
    'eco\tname\tpgn\nD00\tFirst\t1. d4 d5 2. Nf3 Nf6 3. c4\nD00\tSecond\t1. Nf3 Nf6 2. d4 d5 3. e3'
  ]);
  const shared = new Chess();
  for (const move of ['d4', 'd5', 'Nf3', 'Nf6']) shared.move(move);
  const continuation = catalogMoves(transpositions, shared).map((move) => move.san).sort();
  assert(continuation.join() === 'c4,e3', 'Hints should include continuations from transposed positions');

  document.querySelector('#result').textContent = 'PASS';
} catch (error) {
  document.querySelector('#result').textContent = `FAIL: ${error.message}`;
  console.error(error);
}
