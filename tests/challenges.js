import { Chess } from '../src/vendor/chess.js';
import { openings } from '../src/openings.js';
import { variationsFor } from '../src/variations.js';
import { scorePractice, readProgress, recordPractice } from '../src/scoring.js';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function waitFor(condition, message) {
  const deadline = performance.now() + 10000;
  while (!condition()) {
    if (performance.now() > deadline) throw new Error(message);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

const key = 'first-move-progress-v1';
const original = localStorage.getItem(key);
const sessionKey = 'first-move-sessions-v1';
const originalSession = localStorage.getItem(sessionKey);
localStorage.removeItem(sessionKey);
const frame = document.createElement('iframe');
frame.hidden = true;
frame.title = 'Mastery test';
try {
  assert(openings.length === 20, 'There should be 20 challenges');
  assert(new Set(openings.map((opening) => opening.id)).size === openings.length, 'Challenge IDs must be unique');
  for (const opening of openings) {
    const variations = variationsFor(opening);
    assert(variations.length >= 2, `${opening.name}: multiple variations are required`);
    assert(new Set(variations.map((variation) => variation.id)).size === variations.length, `${opening.name}: variation IDs must be unique`);
    for (const variation of variations) {
      const game = new Chess();
      for (const [index, [from, to, san, note]] of variation.moves.entries()) {
        const move = game.move({ from, to });
        assert(move.san === san, `${opening.name}: expected ${san}, got ${move.san}`);
        assert(Boolean(note), `${opening.name}: both sides need a hint`);
      }
    }
    for (let i = 0; i < variations.length; i++) {
      for (let j = i + 1; j < variations.length; j++) {
        const a = variations[i].moves;
        const b = variations[j].moves;
        const difference = a.findIndex((move, index) => b[index] && (move[0] !== b[index][0] || move[1] !== b[index][1]));
        assert(difference >= 0, `${opening.name}: variations must not be identical or prefixes`);
      }
    }
  }
  assert(scorePractice([0, 0], 0, 0) === 1000, 'Immediate perfect moves earn 1000');
  assert(scorePractice([0], 0, 1) === 988, 'One hinted turn costs 12.5 points before rounding');
  assert(scorePractice([0, 0], 0, 2) === 975, 'Hint penalties add up before rounding');
  assert(scorePractice([15000, 30000], 1, 1) === 713, 'Speed, retry and hint scoring');
  assert(scorePractice([60000], 20, 0) === 0, 'Scores cannot go below zero');
  const ids = ['main', 'alternative'];
  assert(readProgress(4, ids).finishes === 4 && readProgress(4, ids).bestScore === null, 'Legacy finishes are retained');
  const legacy = readProgress({ finishes: 3, bestScore: 900, mastered: true }, ids);
  assert(legacy.masteredVariations.join() === 'main' && legacy.mastery === null, 'Previous mastery credits only the original line');
  assert(readProgress({ mastered: true }, ids, false).masteredVariations.length === 0, 'Changed lines cannot inherit old mastery');
  const oldMastery = { finishes: 4, bestScore: 950, masteredVariations: ids };
  assert(readProgress(oldMastery, ids).mastery === 'half' && readProgress(oldMastery, ids).unassistedVariations.length === 0, 'Earlier mastery counts as half because hint use is unknown');
  const first = recordPractice(4, 800, 0, 0, 'main', ids);
  assert(first.finishes === 5 && first.bestScore === 800 && readProgress(first, ids).mastery === null, 'One perfect variation is not opening mastery');
  const lower = recordPractice(first, 700, 1, 0, 'alternative', ids);
  assert(lower.finishes === 6 && lower.bestScore === 800 && readProgress(lower, ids).mastery === null, 'A retry cannot master the variation even without hints');
  const assisted = recordPractice(lower, 900, 0, 1, 'alternative', ids);
  assert(assisted.bestScore === 900 && readProgress(assisted, ids).mastery === 'half', 'Finishing every variation without mistakes earns half mastery if hints were used');
  const improved = recordPractice(assisted, 850, 0, 0, 'alternative', ids);
  assert(readProgress(improved, ids).mastery === 'full', 'Completing both variations without mistakes or hints unlocks full mastery');
  assert(readProgress(recordPractice(improved, 600, 1, 1, 'main', ids), ids).mastery === 'full', 'Later retries and hints do not remove full mastery');
  const oldOneImproved = recordPractice(oldMastery, 800, 0, 0, 'main', ids);
  assert(readProgress(oldOneImproved, ids).mastery === 'half', 'One unassisted replay does not upgrade the whole opening');
  assert(readProgress(recordPractice(oldOneImproved, 800, 0, 0, 'alternative', ids), ids).mastery === 'full', 'Replaying all old lines without hints upgrades legacy mastery');
  assert(readProgress({ unassistedVariations: ids }, ids).mastery === null, 'Unassisted entries cannot create mastery without completed variations');

  localStorage.setItem(key, JSON.stringify({
    'queens-gambit': oldMastery,
    sicilian: {
      finishes: 3,
      masteredVariations: ['main', 'alternative', 'taimanov'],
      unassistedVariations: ['main', 'alternative', 'taimanov']
    }
  }));
  const loaded = new Promise((resolve, reject) => {
    frame.onload = resolve;
    frame.onerror = reject;
  });
  frame.src = '../index.html';
  document.body.append(frame);
  await loaded;
  const app = frame.contentDocument;
  await waitFor(() => !app.querySelector('#hint-button').disabled, 'Catalog did not load');
  const nativeTimeout = frame.contentWindow.setTimeout.bind(frame.contentWindow);
  frame.contentWindow.setTimeout = (callback, delay, ...args) => nativeTimeout(callback, delay === 450 ? 0 : delay, ...args);
  const click = (selector) => app.querySelector(selector).click();
  const card = (name) => [...app.querySelectorAll('.opening-card')].find((item) => item.textContent.includes(name));
  assert(!card("Queen's Gambit").querySelector('.mastery-star'), 'New required lines should make the old star incomplete');
  assert(card("Queen's Gambit").textContent.includes('PLAY 2/'), 'Legacy line credit should remain visible');
  assert(!card('Italian Game').querySelector('.mastery-star'), 'An unpracticed opening should not display a star');
  click('#challenge-mode');
  async function complete(variation, color, hint) {
    if (app.querySelector('#completion-dialog').open) click('#completion-dismiss');
    const selector = app.querySelector('#challenge-line');
    selector.value = variation.id;
    selector.dispatchEvent(new frame.contentWindow.Event('change', { bubbles: true }));
    await waitFor(() => !app.querySelector('#hint-button').disabled, 'Challenge did not start');
    for (let i = color === 'w' ? 0 : 1; i < variation.moves.length; i += 2) {
      if (hint && i < 2) click('#hint-button');
      const [from, to] = variation.moves[i];
      click(`[data-square="${from}"]`);
      click(`[data-square="${to}"]`);
      await waitFor(() => app.querySelector('#completion-dialog').open || !app.querySelector('#hint-button').disabled, 'Challenge did not advance');
    }
    assert(app.querySelector('#completion-dialog').open, 'Completing a line should show the result');
  }
  const lines = variationsFor(openings[0]);
  const [main, ...otherLines] = lines;
  await complete(main, 'w', true);
  assert(!card('Italian Game').querySelector('.mastery-star'), 'One completed line should not unlock an opening star');
  assert(app.querySelector('#variation-progress .mastery-star.half'), 'A hinted line should display half-star progress');
  for (const variation of otherLines) await complete(variation, 'w', false);
  assert(card('Italian Game').querySelector('.mastery-star.half'), 'Mixed hinted and unassisted lines should display a half star');
  assert(card('Italian Game').querySelector('.mastery-star').getAttribute('aria-label') === 'Play half-star mastery', 'The half star should identify its track');
  assert(app.querySelector('#completion-mastery').textContent.includes('Half-star mastery unlocked'), 'Completion should explain half-star mastery');
  await complete(main, 'w', false);
  assert(card('Italian Game').querySelector('.mastery-star:not(.half)'), 'Unassisted replays of both lines should display a full star');
  assert(card('Italian Game').querySelector('.mastery-star').getAttribute('aria-label') === 'Play full-star mastery', 'The full star should identify its track');
  assert(app.querySelector('#completion-mastery').textContent.includes('Full-star mastery unlocked'), 'Completion should celebrate a full-star upgrade');
  click('#completion-dismiss');
  const track = app.querySelector('#challenge-track');
  track.value = 'face';
  track.dispatchEvent(new frame.contentWindow.Event('change', { bubbles: true }));
  for (const variation of lines) await complete(variation, 'b', false);
  assert(card('Italian Game').querySelector('[aria-label="Face full-star mastery"]'), 'Facing the opening should earn a separate star');
  assert(card('Italian Game').querySelector('[aria-label="Play full-star mastery"]'), 'Facing the opening must preserve the play star');
  const stored = JSON.parse(localStorage.getItem(key));
  assert(readProgress(stored.italian, lines.map((line) => line.id)).mastery === 'full' && stored.italian.finishes === lines.length + 1, 'Play mastery and finish count should persist');
  assert(readProgress(stored.italian.face, lines.map((line) => line.id)).mastery === 'full'
    && stored.italian.face.finishes === lines.length, 'Face mastery and finish count should persist independently');
  assert(readProgress(stored['queens-gambit'], ids).mastery === 'half' && stored['queens-gambit'].bestScore === 950, 'Saving new progress should preserve older records as half mastery');
  const reloaded = new Promise((resolve, reject) => {
    frame.onload = resolve;
    frame.onerror = reject;
  });
  frame.contentWindow.location.reload();
  await reloaded;
  await waitFor(() => ['data/positions.json', 'data/opening-frequencies.json'].every((path) =>
    frame.contentWindow.performance.getEntriesByType('resource').some((entry) => entry.name.endsWith(path) && entry.responseEnd > 0)
  ), 'Opening data did not reload');
  assert([...frame.contentDocument.querySelectorAll('.opening-card')].find((item) => item.textContent.includes('Italian Game')).querySelector('.mastery-star:not(.half)'), 'The full star should survive a reload');
  assert(frame.contentDocument.querySelector('#challenge-track').value === 'face', 'The selected track should survive a reload');
  assert([...frame.contentDocument.querySelectorAll('.opening-card')].find((item) => item.textContent.includes('Italian Game')).querySelector('[aria-label="Face full-star mastery"]'), 'The face star should survive a reload');
  const restoredApp = frame.contentDocument;
  [...restoredApp.querySelectorAll('.opening-card')].find((item) => item.textContent.includes('Sicilian Defense')).click();
  const restoredTrack = restoredApp.querySelector('#challenge-track');
  restoredTrack.value = 'play';
  restoredTrack.dispatchEvent(new frame.contentWindow.Event('change', { bubbles: true }));
  await waitFor(() => !restoredApp.querySelector('#hint-button').disabled, 'Sicilian challenge did not start');
  restoredApp.querySelector('[data-square="c7"]').click();
  restoredApp.querySelector('[data-square="c5"]').click();
  await waitFor(() => !restoredApp.querySelector('#hint-button').disabled, 'Sicilian opponent did not respond');
  assert(restoredApp.querySelector('[data-square="c3"]').getAttribute('aria-label') === 'c3, white pawn',
    'The computer should prioritize the unfinished Alapin opponent response');
  document.querySelector('#result').textContent = 'PASS';
} catch (error) {
  document.querySelector('#result').textContent = `FAIL: ${error.message}`;
  console.error(error);
} finally {
  frame.remove();
  if (original === null) localStorage.removeItem(key);
  else localStorage.setItem(key, original);
  if (originalSession === null) localStorage.removeItem(sessionKey);
  else localStorage.setItem(sessionKey, originalSession);
}
