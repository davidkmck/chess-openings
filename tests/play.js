import { Chess } from '../src/vendor/chess.js';
import { catalogMoves } from '../src/catalog-builder.js';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function waitFor(condition, message) {
  const deadline = performance.now() + 3000;
  while (!condition()) {
    if (performance.now() > deadline) throw new Error(message);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

const frame = document.createElement('iframe');
frame.hidden = true;
frame.title = 'Play mode test';
try {
  const loaded = new Promise((resolve, reject) => {
    frame.onload = resolve;
    frame.onerror = reject;
  });
  frame.src = '../index.html';
  document.body.append(frame);
  await loaded;
  const app = frame.contentDocument;
  const response = await fetch('../data/positions.json');
  if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
  const catalog = await response.json();
  await waitFor(() => !app.querySelector('#hint-button').disabled, 'Catalog did not load');
  frame.contentWindow.Math.random = () => 0;
  const click = (selector) => app.querySelector(selector).click();
  const move = (from, to) => {
    click(`[data-square="${from}"]`);
    click(`[data-square="${to}"]`);
  };
  const plies = () => app.querySelector('#board-progress').textContent;
  const kicker = () => app.querySelector('#status-kicker').textContent;

  click('#play-mode');
  assert(app.querySelector('#side-pill').textContent === 'PLAYING WHITE', 'White is the default side');
  click('#hint-button');
  assert(app.querySelectorAll('.hint-arrows line').length > 0, 'Hints should show catalogued choices');
  move('e2', 'e4');
  await waitFor(() => plies() === '2 PLIES', 'Computer did not reply');
  const game = new Chess();
  game.move('e4');
  const reply = catalogMoves(catalog, game)[0];
  game.move({ from: reply.from, to: reply.to, ...(reply.promotion ? { promotion: reply.promotion } : {}) });
  assert(app.querySelector('#move-history').textContent.includes(reply.san), 'Computer must use a catalogued reply');

  const departure = game.moves({ verbose: true }).find((candidate) => {
    game.move({ from: candidate.from, to: candidate.to, ...(candidate.promotion ? { promotion: candidate.promotion } : {}) });
    const unavailable = !game.isGameOver() && catalogMoves(catalog, game).length === 0;
    game.undo();
    return unavailable;
  });
  assert(departure, 'Expected a legal move outside the catalog');
  move(departure.from, departure.to);
  assert(kicker() === 'PLAY STOPPED', 'An uncatalogued continuation should stop play');
  assert(!app.querySelector('#undo-button').disabled, 'Undo must remain available');
  click('#undo-button');
  assert(plies() === '2 PLIES', 'Undo should restore the player’s previous decision');
  click('#undo-button');
  assert(plies() === '0 PLIES', 'Undo should take back the player move and computer reply');

  click('#flip-button');
  click('#flip-button');
  await new Promise((resolve) => setTimeout(resolve, 600));
  assert(plies() === '0 PLIES', 'Flipping back must cancel the pending computer move');
  move('e2', 'e4');
  click('#flip-button');
  await new Promise((resolve) => setTimeout(resolve, 600));
  assert(plies() === '1 PLY' && app.querySelector('#side-pill').textContent === 'PLAYING BLACK', 'Flipping must immediately transfer the current turn');

  click('#restart-button');
  await waitFor(() => plies() === '1 PLY', 'Computer should open when the player is Black');
  const first = new Chess();
  const whiteMove = catalogMoves(catalog, first)[0];
  first.move({ from: whiteMove.from, to: whiteMove.to, ...(whiteMove.promotion ? { promotion: whiteMove.promotion } : {}) });
  const blackMove = catalogMoves(catalog, first)[0];
  move(blackMove.from, blackMove.to);
  await waitFor(() => plies() === '3 PLIES', 'Computer should reply when playing White');
  click('#undo-button');
  assert(plies() === '1 PLY', 'Undo should return to Black’s previous turn');

  click('#restart-button');
  click('#explore-mode');
  await new Promise((resolve) => setTimeout(resolve, 600));
  assert(plies() === '0 PLIES' && app.querySelector('#training-category').textContent === 'EXPLORE OPENINGS', 'Changing modes must cancel the computer');
  click('#flip-button');
  click('#play-mode');
  assert(app.querySelector('#side-pill').textContent === 'PLAYING BLACK', 'Entering play must retain the chosen orientation');
  await waitFor(() => plies() === '1 PLY', 'Computer should open when entering play with Black at the bottom');
  document.querySelector('#result').textContent = 'PASS';
} catch (error) {
  document.querySelector('#result').textContent = `FAIL: ${error.message}`;
  console.error(error);
} finally {
  frame.remove();
}
