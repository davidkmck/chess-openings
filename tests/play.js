import { Chess } from '../src/vendor/chess.js';
import { catalogMoves, identifyPosition } from '../src/catalog-builder.js';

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

const sessionKey = 'first-move-sessions-v1';
const originalSession = localStorage.getItem(sessionKey);
localStorage.removeItem(sessionKey);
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

  assert(app.querySelector('#training-category').textContent === 'PLAY OPENINGS', 'Play openings should be the default mode');
  click('#play-mode');
  await waitFor(() => kicker() === 'YOUR BOARD', 'Opening frequencies did not load');
  assert(app.querySelector('#side-pill').textContent === 'PLAYING WHITE', 'White is the default side');
  assert(!app.querySelector('#bottom-turn-indicator').hidden && app.querySelector('#bottom-turn-indicator').textContent === 'YOUR TURN' && app.querySelector('#top-turn-indicator').hidden, 'The player turn should be highlighted beside White');
  move('c2', 'c3');
  assert(app.querySelector('#catalog-dialog').open && app.querySelector('#catalog-title').textContent === 'Opening line complete!', 'A catalogued endpoint should celebrate completion');
  assert(app.querySelector('#top-turn-indicator').hidden && app.querySelector('#bottom-turn-indicator').hidden, 'A paused catalog endpoint should not show an active turn');
  click('#catalog-dismiss');
  assert(!app.querySelector('#catalog-dialog').open && !app.querySelector('#catalog-options').hidden, 'Closing the dialog should leave its choices available');
  click('#catalog-options');
  assert(app.querySelector('#catalog-dialog').open, 'Catalog choices should reopen');
  click('#catalog-restart');
  assert(plies() === '0 PLIES' && !app.querySelector('#catalog-dialog').open, 'Dialog restart should begin a new catalog game');
  click('#hint-button');
  assert(app.querySelectorAll('.hint-arrows line').length > 0, 'Hints should show catalogued choices');
  assert(app.querySelector('#hint-button').getAttribute('aria-pressed') === 'true' && !app.querySelector('#hint-message').hidden, 'Visible hints should be indicated');
  click('#hint-button');
  assert(app.querySelectorAll('.hint-arrows line').length === 0 && app.querySelector('#hint-message').hidden, 'Hide hints should remove the arrows and message');
  assert(app.querySelector('#hint-button').getAttribute('aria-pressed') === 'false' && app.querySelector('#hint-button').textContent.includes('Show hints'), 'The hint control should return to its off state');
  click('#hint-button');
  assert(app.querySelectorAll('.hint-arrows line').length > 0, 'Hints should be available again after hiding');
  move('e2', 'e4');
  assert(!app.querySelector('#top-turn-indicator').hidden && app.querySelector('#top-turn-indicator').textContent === 'THINKING' && app.querySelector('#bottom-turn-indicator').hidden, 'The computer turn should be highlighted while it chooses a move');
  await waitFor(() => plies() === '2 PLIES', 'Computer did not reply');
  assert(!app.querySelector('#bottom-turn-indicator').hidden && app.querySelector('#bottom-turn-indicator').textContent === 'YOUR TURN', 'The turn indicator should return to the player after the reply');
  const game = new Chess();
  game.move('e4');
  const reply = catalogMoves(catalog, game)[0];
  game.move({ from: reply.from, to: reply.to, ...(reply.promotion ? { promotion: reply.promotion } : {}) });
  assert(app.querySelector('#move-history').textContent.includes(reply.san), 'Computer must use a catalogued reply');

  const departure = game.moves({ verbose: true }).find((candidate) => {
    game.move({ from: candidate.from, to: candidate.to, ...(candidate.promotion ? { promotion: candidate.promotion } : {}) });
    const unavailable = !game.isGameOver() && !identifyPosition(catalog, game).matched;
    game.undo();
    return unavailable;
  });
  assert(departure, 'Expected a legal move outside the catalog');
  move(departure.from, departure.to);
  assert(kicker() === 'PLAY STOPPED', 'An uncatalogued continuation should stop play');
  assert(app.querySelector('#catalog-dialog').open, 'Catalog end should show the choices dialog');
  assert(app.querySelector('#catalog-title').textContent === 'Beyond the catalog', 'An uncatalogued move must not be described as a completed line');
  assert(!app.querySelector('#undo-button').disabled, 'Undo must remain available');
  click('#catalog-undo');
  assert(plies() === '2 PLIES', 'Undo should restore the player’s previous decision');
  assert(!app.querySelector('#catalog-dialog').open, 'Undo should close the dialog');
  move(departure.from, departure.to);
  app.querySelector('#catalog-depth').value = '1';
  click('#catalog-continue');
  await waitFor(() => plies() === '4 PLIES', 'Engine did not reply');
  assert(!app.querySelector('#engine-settings').hidden, 'Engine settings should be available');
  assert(app.querySelector('#engine-depth').value === '1', 'Selected depth should carry into engine play');
  app.querySelector('#engine-depth').value = '2';
  app.querySelector('#engine-depth').dispatchEvent(new Event('change'));
  click('#undo-button');
  assert(plies() === '2 PLIES' && kicker() === 'ENGINE PLAY', 'Undo should keep engine play active');
  assert(app.querySelector('#hint-button').disabled, 'Catalog hints should be disabled in engine play');
  move(departure.from, departure.to);
  await waitFor(() => plies() === '4 PLIES', 'Engine did not reply at depth 2');
  click('#undo-button');
  assert(plies() === '2 PLIES', 'Undo should work after a depth 2 engine reply');
  click('#restart-button');
  assert(plies() === '0 PLIES' && app.querySelector('#engine-settings').hidden, 'Restart should return to catalog play');
  move('e2', 'e4');
  await waitFor(() => plies() === '2 PLIES', 'Computer did not reply after restart');
  move(departure.from, departure.to);
  const NativeWorker = frame.contentWindow.Worker;
  frame.contentWindow.Worker = class {
    constructor() { throw new Error('Test worker failure'); }
  };
  click('#catalog-continue');
  assert(kicker() === 'ENGINE UNAVAILABLE' && !app.querySelector('#engine-retry').hidden, 'Engine failure should be visible and retryable');
  frame.contentWindow.Worker = NativeWorker;
  click('#engine-retry');
  await waitFor(() => plies() === '4 PLIES', 'Retry should recover from a worker failure');
  click('#undo-button');
  click('#restart-button');
  move('e2', 'e4');
  await waitFor(() => plies() === '2 PLIES', 'Catalog should work after engine failure and restart');
  move(departure.from, departure.to);
  let heldWorker;
  class HeldWorker {
    constructor() {
      heldWorker = this;
      this.listeners = {};
      this.terminated = false;
    }
    addEventListener(type, listener) { this.listeners[type] = listener; }
    postMessage() {}
    terminate() { this.terminated = true; }
  }
  frame.contentWindow.Worker = HeldWorker;
  click('#catalog-continue');
  click('#flip-button');
  assert(heldWorker.terminated, 'Switching sides must cancel the engine search');
  heldWorker.listeners.message({ data: { move: { from: 'a7', to: 'a6' } } });
  assert(plies() === '3 PLIES', 'A stale engine result must not play after switching sides');
  frame.contentWindow.Worker = NativeWorker;
  click('#restart-button');
  await waitFor(() => plies() === '1 PLY', 'Restart should retain the selected Black side');
  click('#flip-button');
  await waitFor(() => plies() === '2 PLIES', 'Switching to White should let the computer play Black');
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
  assert(!app.querySelector('#bottom-turn-indicator').hidden && app.querySelector('#bottom-turn-indicator').getAttribute('aria-label') === 'White: to move', 'Explore should indicate White to move');
  move('e2', 'e4');
  assert(!app.querySelector('#top-turn-indicator').hidden && app.querySelector('#top-turn-indicator').getAttribute('aria-label') === 'Black: to move', 'Explore should indicate Black after White moves');
  click('#flip-button');
  assert(!app.querySelector('#bottom-turn-indicator').hidden && app.querySelector('#bottom-turn-indicator').getAttribute('aria-label') === 'Black: to move', 'The indicator should follow the side when the board is flipped');
  click('#undo-button');
  assert(!app.querySelector('#top-turn-indicator').hidden && app.querySelector('#top-turn-indicator').getAttribute('aria-label') === 'White: to move', 'Undo should update the indicator');
  click('#flip-button');
  click('#hint-button');
  assert(app.querySelectorAll('.hint-arrows line').length > 0, 'Explore hints should still appear');
  click('#hint-button');
  assert(app.querySelectorAll('.hint-arrows line').length === 0 && app.querySelector('#hint-message').hidden, 'Explore hints should still hide');
  click('#flip-button');
  click('#play-mode');
  assert(app.querySelector('#side-pill').textContent === 'PLAYING BLACK', 'Entering play must retain the chosen orientation');
  await waitFor(() => plies() === '1 PLY', 'Computer should open when entering play with Black at the bottom');
  frame.contentWindow.Math.random = () => 0.5;
  click('#restart-button');
  await waitFor(() => plies() === '1 PLY', 'Computer should open after restart');
  assert(app.querySelector('[data-square="e4"]').getAttribute('aria-label') === 'e4, white pawn', 'Computer should favor the sampled common opening moves');
  click('#challenge-mode');
  assert(!app.querySelector('#bottom-turn-indicator').hidden && app.querySelector('#bottom-turn-indicator').textContent === 'YOUR TURN', 'Challenge turns should be highlighted');
  click('#hint-button');
  click('#hint-button');
  assert(app.querySelectorAll('.hint-square').length > 0 && app.querySelector('#status-message').textContent.includes('Practiced'), 'Challenge hints should remain visible when clicked again');
  click('#flip-button');
  assert(!app.querySelector('#top-turn-indicator').hidden && app.querySelector('#top-turn-indicator').textContent === 'YOUR TURN', 'Flipping a challenge should keep the player indicator on their side');
  document.querySelector('#result').textContent = 'PASS';
} catch (error) {
  document.querySelector('#result').textContent = `FAIL: ${error.message}`;
  console.error(error);
} finally {
  frame.remove();
  if (originalSession === null) localStorage.removeItem(sessionKey);
  else localStorage.setItem(sessionKey, originalSession);
}
