import { Chess } from '../src/vendor/chess.js';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function waitFor(condition, message) {
  const deadline = performance.now() + 5000;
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
frame.title = 'Game result test';
try {
  const loaded = new Promise((resolve, reject) => {
    frame.onload = resolve;
    frame.onerror = reject;
  });
  frame.src = '../index.html';
  document.body.append(frame);
  await loaded;
  let app = frame.contentDocument;
  const click = (selector) => app.querySelector(selector).click();
  const move = (from, to) => {
    click(`[data-square="${from}"]`);
    click(`[data-square="${to}"]`);
  };
  const plies = () => app.querySelector('#board-progress').textContent;
  await waitFor(() => !app.querySelector('#hint-button').disabled, 'Catalog did not load');
  const nativeWorker = frame.contentWindow.Worker;
  function scriptedEngine(responses) {
    frame.contentWindow.Worker = class {
      constructor() { this.listeners = {}; this.terminated = false; }
      addEventListener(type, listener) { this.listeners[type] = listener; }
      terminate() { this.terminated = true; }
      postMessage({ history }) {
        const game = new Chess();
        for (const san of history) game.move(san);
        const played = game.move(responses.shift());
        setTimeout(() => {
          if (!this.terminated) this.listeners.message({ data: { move: { from: played.from, to: played.to, promotion: played.promotion } } });
        }, 0);
      }
    };
  }
  async function reply(from, to, expected) {
    move(from, to);
    await waitFor(() => plies() === `${expected} PLIES`, `Expected ${expected} plies`);
  }
  function begin(responses) {
    scriptedEngine(responses);
    move('c2', 'c3');
    assert(app.querySelector('#catalog-dialog').open, 'Expected catalog endpoint');
    click('#catalog-continue');
  }

  begin(['e5', 'Nc6', 'a6', 'h6']);
  await waitFor(() => plies() === '2 PLIES', 'First engine reply did not arrive');
  await reply('e2', 'e4', 4);
  await reply('f1', 'c4', 6);
  await reply('d1', 'h5', 8);
  move('h5', 'f7');
  assert(app.querySelector('#result-dialog').open && app.querySelector('#result-title').textContent === 'Checkmate! You win!', 'White checkmate should celebrate a player win');
  assert(app.querySelector('#top-turn-indicator').hidden && app.querySelector('#bottom-turn-indicator').hidden, 'A completed game should not show an active turn');
  assert(app.querySelector('#result-dialog').classList.contains('victory'), 'A player win should show the victory effect');
  const reloaded = new Promise((resolve) => { frame.onload = resolve; });
  frame.contentWindow.location.reload();
  await reloaded;
  app = frame.contentDocument;
  await waitFor(() => app.querySelector('#result-dialog').open, 'Game result did not restore');
  assert(app.querySelector('#result-title').textContent === 'Checkmate! You win!' && app.querySelector('#result-dialog').classList.contains('victory'), 'Reloading should preserve the result and victory effect');
  click('#result-dismiss');
  const dismissedReload = new Promise((resolve) => { frame.onload = resolve; });
  frame.contentWindow.location.reload();
  await dismissedReload;
  app = frame.contentDocument;
  await waitFor(() => !app.querySelector('#result-options').hidden, 'Dismissed result did not restore');
  assert(!app.querySelector('#result-dialog').open && app.querySelector('#status-title').textContent === 'Checkmate! You win!', 'A dismissed result should remain available without reopening');
  click('#undo-button');
  assert(app.querySelector('#status-kicker').textContent === 'ENGINE PLAY', 'Undo should return to engine play after a win');
  move('h5', 'f7');
  assert(app.querySelector('#result-dialog').open, 'Checkmate after undo should show the result again');
  click('#result-dismiss');
  click('#flip-button');
  assert(app.querySelector('#status-title').textContent === 'Checkmate! You win!', 'Flipping after the game must not change its result');
  click('#result-options');
  assert(app.querySelector('#result-dialog').open, 'A dismissed result should reopen');
  click('#result-restart');
  click('#flip-button');
  click('#restart-button');

  begin(['e5', 'Bc5', 'Qh4#']);
  await waitFor(() => plies() === '2 PLIES', 'First engine reply did not arrive');
  await reply('f2', 'f3', 4);
  await reply('g2', 'g4', 6);
  assert(app.querySelector('#result-dialog').open && app.querySelector('#result-title').textContent === 'Checkmate.', 'Computer checkmate should show a loss');
  assert(!app.querySelector('#result-dialog').classList.contains('victory'), 'A loss must not show the victory effect');
  assert(app.querySelector('#result-description').textContent.includes('Black wins'), 'The winner should be identified');
  click('#result-dismiss');
  click('#undo-button');
  assert(!app.querySelector('#result-dialog').open && app.querySelector('#status-kicker').textContent === 'ENGINE PLAY', 'Undo should dismiss the result and retain engine play');
  click('#restart-button');

  begin(['e5', 'Nc6', 'Nb8', 'Nc6', 'Nb8']);
  await waitFor(() => plies() === '2 PLIES', 'First engine reply did not arrive');
  await reply('g1', 'f3', 4);
  await reply('f3', 'g1', 6);
  await reply('g1', 'f3', 8);
  await reply('f3', 'g1', 10);
  assert(app.querySelector('#result-title').textContent === 'Game drawn.', 'A draw should be announced');
  assert(app.querySelector('#result-description').textContent.includes('Threefold repetition'), 'The draw reason should be shown');
  assert(!app.querySelector('#result-dialog').classList.contains('victory'), 'A draw must not show the victory effect');
  click('#result-restart');

  scriptedEngine(['f3', 'g4']);
  move('c2', 'c3');
  click('#catalog-dismiss');
  click('#flip-button');
  click('#catalog-continue');
  await reply('e7', 'e5', 3);
  await reply('f8', 'c5', 5);
  move('d8', 'h4');
  assert(app.querySelector('#result-dialog').open && app.querySelector('#result-title').textContent === 'Checkmate! You win!', 'Black checkmate should celebrate a player win');
  assert(app.querySelector('#result-description').textContent.includes('Black wins'), 'The Black winner should be identified');
  click('#result-dismiss');
  click('#explore-mode');
  move('f2', 'f3');
  move('e7', 'e5');
  move('g2', 'g4');
  move('d8', 'h4');
  assert(!app.querySelector('#result-dialog').open, 'Explore mode should not show a play result');
  frame.contentWindow.Worker = nativeWorker;
  document.querySelector('#result').textContent = 'PASS';
} catch (error) {
  document.querySelector('#result').textContent = `FAIL: ${error.message}`;
  console.error(error);
} finally {
  frame.remove();
  if (originalSession === null) localStorage.removeItem(sessionKey);
  else localStorage.setItem(sessionKey, originalSession);
}
