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

const sessionKey = 'first-move-sessions-v1';
const progressKey = 'first-move-progress-v1';
const originalSession = localStorage.getItem(sessionKey);
const originalProgress = localStorage.getItem(progressKey);
localStorage.removeItem(sessionKey);
localStorage.removeItem(progressKey);
const frame = document.createElement('iframe');
frame.hidden = true;
frame.title = 'Session test';

async function load() {
  const loaded = new Promise((resolve, reject) => {
    frame.onload = resolve;
    frame.onerror = reject;
  });
  frame.src = '../index.html';
  if (!frame.isConnected) document.body.append(frame);
  await loaded;
  await waitFor(() => ['data/positions.json', 'data/opening-frequencies.json'].every((path) =>
    frame.contentWindow.performance.getEntriesByType('resource').some((entry) => entry.name.endsWith(path) && entry.responseEnd > 0)
  ), 'Opening data did not load');
  return frame.contentDocument;
}

try {
  let app = await load();
  const click = (selector) => app.querySelector(selector).click();
  const move = (from, to) => {
    click(`[data-square="${from}"]`);
    click(`[data-square="${to}"]`);
  };
  const sessions = () => JSON.parse(localStorage.getItem(sessionKey)).sessions;
  await waitFor(() => !app.querySelector('#hint-button').disabled, 'Play did not start');
  move('e2', 'e4');
  click('#explore-mode');
  assert(sessions().play.moves.join() === 'e4', 'Leaving play should save a pending computer turn');
  await new Promise((resolve) => setTimeout(resolve, 600));
  assert(sessions().play.moves.join() === 'e4', 'The computer must not move in an inactive mode');
  move('d2', 'd4');
  move('d7', 'd5');
  click('#playback-button');
  assert(app.querySelector('#playback-dialog').open && app.querySelector('#playback-position').textContent === 'Move 2 of 2', 'Playback should open at the current position');
  click('#playback-start');
  click('#playback-next');
  assert(app.querySelector('#playback-board [data-square="d4"]').getAttribute('aria-label') === 'd4, white pawn', 'Playback should step through the recorded moves');
  assert(app.querySelector('#playback-board [data-square="d4"]').classList.contains('last-move'), 'Playback should highlight the last move');
  click('#playback-close');
  assert(app.querySelector('#board-progress').textContent === '2 PLIES' && sessions().explore.moves.join() === 'd4,d5', 'Playback must not change the current game');
  click('#hint-button');
  click('#flip-button');
  click('#challenge-mode');
  move('e2', 'e5');
  click('#hint-button');
  move('e2', 'e4');
  click('#explore-mode');
  assert(sessions().challenge.mistakes === 1 && sessions().challenge.hintedTurns === 1, 'Challenge retries and hints should be saved');
  assert(sessions().challenge.moves.join() === 'e4', 'Leaving a challenge should save its pending opponent move');
  assert(app.querySelector('#board-progress').textContent === '2 PLIES' && app.querySelector('#flip-button').getAttribute('aria-pressed') === 'true', 'Explore should restore its board and orientation');
  assert(app.querySelector('#hint-button').getAttribute('aria-pressed') === 'true', 'Explore should restore visible hints');
  await new Promise((resolve) => setTimeout(resolve, 600));
  assert(sessions().challenge.moves.join() === 'e4', 'The challenge opponent must not move in an inactive mode');
  click('#challenge-mode');
  await waitFor(() => app.querySelector('#board-progress').textContent === '1 / 5 MOVES' && !app.querySelector('#hint-button').disabled, 'The saved challenge opponent did not move');
  assert(app.querySelector('[data-square="e5"]').getAttribute('aria-label') === 'e5, black pawn', 'The saved challenge should resume at its next turn');
  click('#hint-button');
  click('[data-square="g1"]');
  await new Promise((resolve) => setTimeout(resolve, 100));
  click('#explore-mode');
  const pausedTime = sessions().challenge.turnElapsed;
  await new Promise((resolve) => setTimeout(resolve, 250));
  click('#challenge-mode');
  assert(app.querySelector('[data-square="g1"]').getAttribute('aria-pressed') === 'true' && app.querySelectorAll('.hint-square').length > 0, 'Selected piece and hint should survive switching modes');
  assert(sessions().challenge.turnElapsed - pausedTime < 150, 'Challenge time should pause while another mode is active');
  app = await load();
  assert(app.querySelector('#training-category').textContent === 'OPENING CHALLENGE', 'The last active mode should survive reload');
  assert(app.querySelector('[data-square="g1"]').getAttribute('aria-pressed') === 'true' && app.querySelectorAll('.hint-square').length > 0, 'Challenge selection and hints should survive reload');
  assert(sessions().challenge.mistakes === 1 && sessions().challenge.hintedTurns === 2, 'Challenge penalties should survive reload');
  click('[data-square="f3"]');
  await waitFor(() => !app.querySelector('#hint-button').disabled, 'Challenge did not advance');
  for (const [from, to] of [['f1', 'c4'], ['c2', 'c3'], ['d2', 'd3']]) {
    move(from, to);
    await waitFor(() => app.querySelector('#completion-dialog').open || !app.querySelector('#hint-button').disabled, 'Challenge did not advance');
  }
  assert(app.querySelector('#completion-dialog').open && app.querySelector('#completion-details').textContent === '1 retry · 2 hinted turns', 'Restored penalties should affect the completed challenge');
  assert(JSON.parse(localStorage.getItem(progressKey)).italian.finishes === 1, 'Challenge completion should be recorded once');
  app = await load();
  assert(app.querySelector('#completion-dialog').open && app.querySelector('#completion-details').textContent === '1 retry · 2 hinted turns', 'The completion dialog should survive reload');
  assert(JSON.parse(localStorage.getItem(progressKey)).italian.finishes === 1, 'Restoring a completed challenge must not record it twice');
  click('#completion-dismiss');
  click('#play-mode');
  await waitFor(() => app.querySelector('#board-progress').textContent === '2 PLIES', 'The saved computer turn did not resume');
  app = await load();
  assert(app.querySelector('#training-category').textContent === 'PLAY OPENINGS' && app.querySelector('#board-progress').textContent === '2 PLIES', 'Play history and active mode should survive reload');
  click('#undo-button');
  assert(app.querySelector('#board-progress').textContent === '0 PLIES', 'Undo should work after restoring play history');
  move('c2', 'c3');
  assert(app.querySelector('#catalog-dialog').open, 'Expected a catalog endpoint');
  click('#catalog-dismiss');
  app = await load();
  assert(!app.querySelector('#catalog-dialog').open && !app.querySelector('#catalog-options').hidden, 'A dismissed catalog dialog should stay dismissed after reload');
  click('#catalog-options');
  app.querySelector('#catalog-depth').value = '1';
  app.querySelector('#catalog-depth').dispatchEvent(new frame.contentWindow.Event('change', { bubbles: true }));
  click('#catalog-continue');
  await waitFor(() => app.querySelector('#board-progress').textContent === '2 PLIES', 'Engine did not reply');
  app = await load();
  assert(!app.querySelector('#engine-settings').hidden && app.querySelector('#engine-depth').value === '1', 'Engine mode and depth should survive reload');
  click('#restart-button');
  assert(app.querySelector('#board-progress').textContent === '0 PLIES' && app.querySelector('#engine-settings').hidden, 'Restart should reset only the current mode');
  click('#explore-mode');
  assert(app.querySelector('#board-progress').textContent === '2 PLIES', 'Restarting play must not reset Explore');
  click('#undo-button');
  assert(app.querySelector('#board-progress').textContent === '1 PLY', 'Undo should work after restoring Explore');
  click('#restart-button');
  for (const [from, to] of [['a2', 'a4'], ['h7', 'h5'], ['a4', 'a5'], ['h5', 'h4'], ['a5', 'a6'], ['h4', 'h3'], ['a6', 'b7'], ['h3', 'g2'], ['b7', 'a8']]) {
    move(from, to);
  }
  assert(app.querySelector('#promotion-dialog').open, 'Expected a promotion choice');
  app = await load();
  assert(app.querySelector('#promotion-dialog').open, 'A pending promotion should survive reload');
  click('[data-promotion="q"]');
  assert(app.querySelector('[data-square="a8"]').getAttribute('aria-label') === 'a8, white queen', 'The restored promotion should complete the intended move');
  click('#challenge-mode');
  const otherOpening = [...app.querySelectorAll('.opening-card')].find((item) => item.textContent.includes("Queen's Gambit"));
  assert(otherOpening, 'Expected a second challenge opening');
  otherOpening.click();
  assert(app.querySelector('#opening-name').textContent.includes('Queen') && app.querySelector('#board-progress').textContent.startsWith('0 /'), 'Choosing another opening should start a new challenge');
  frame.remove();
  const damaged = JSON.parse(localStorage.getItem(sessionKey));
  damaged.activeMode = 'challenge';
  damaged.sessions.challenge.moves = ['not a move'];
  localStorage.setItem(sessionKey, JSON.stringify(damaged));
  app = await load();
  assert(!app.querySelector('#app-notice').hidden && app.querySelector('#app-notice').textContent.includes('could not be restored'), 'A damaged session should produce a visible notice');
  click('#explore-mode');
  assert(app.querySelector('[data-square="a8"]').getAttribute('aria-label') === 'a8, white queen', 'A damaged session must not discard other modes');
  frame.remove();
  const inconsistent = JSON.parse(localStorage.getItem(sessionKey));
  inconsistent.activeMode = 'play';
  inconsistent.sessions.play.completed = true;
  localStorage.setItem(sessionKey, JSON.stringify(inconsistent));
  app = await load();
  assert(!app.querySelector('#app-notice').hidden && app.querySelector('#app-notice').textContent.includes('could not be restored'), 'Inconsistent completion state should be reported instead of crashing');
  click('#explore-mode');
  assert(app.querySelector('[data-square="a8"]').getAttribute('aria-label') === 'a8, white queen', 'Inconsistent data must not discard other modes');
  click('#challenge-mode');
  await waitFor(() => !app.querySelector('#hint-button').disabled, 'Challenge did not start for preview');
  click('#playback-button');
  const source = app.querySelector('#playback-source');
  source.value = '0';
  source.dispatchEvent(new frame.contentWindow.Event('change', { bubbles: true }));
  assert(app.querySelector('#playback-position').textContent.startsWith('Move 0 of '), 'A variation preview should start at the initial position');
  assert(sessions().challenge.hintedTurns === 1, 'Previewing an active challenge should count as a hint');
  const pausedForPreview = sessions().challenge.turnElapsed;
  await new Promise((resolve) => setTimeout(resolve, 200));
  frame.contentWindow.dispatchEvent(new frame.contentWindow.Event('pagehide'));
  assert(sessions().challenge.turnElapsed - pausedForPreview < 100, 'The challenge clock must pause during playback');
  click('#playback-next');
  click('#playback-play');
  await waitFor(() => app.querySelector('#playback-position').textContent.startsWith('Move 2 of '), 'Playback should advance automatically');
  click('#playback-play');
  click('#playback-close');
  assert(sessions().challenge.moves.length === 0, 'Previewing must not play moves in the active challenge');
  document.querySelector('#result').textContent = 'PASS';
} catch (error) {
  document.querySelector('#result').textContent = `FAIL: ${error.message}`;
  console.error(error);
} finally {
  frame.remove();
  if (originalSession === null) localStorage.removeItem(sessionKey);
  else localStorage.setItem(sessionKey, originalSession);
  if (originalProgress === null) localStorage.removeItem(progressKey);
  else localStorage.setItem(progressKey, originalProgress);
}
