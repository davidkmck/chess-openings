function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const key = 'first-move-appearance-v1';
const original = localStorage.getItem(key);
const sessionKey = 'first-move-sessions-v1';
const originalSession = localStorage.getItem(sessionKey);
localStorage.removeItem(sessionKey);
const frame = document.createElement('iframe');
frame.hidden = true;
frame.title = 'Appearance test';
async function load() {
  const loaded = new Promise((resolve, reject) => {
    frame.onload = resolve;
    frame.onerror = reject;
  });
  frame.src = '../index.html';
  if (!frame.isConnected) document.body.append(frame);
  await loaded;
  const deadline = performance.now() + 10000;
  while (frame.contentDocument.querySelector('#hint-button').disabled || !['data/positions.json', 'data/opening-frequencies.json'].every((path) =>
    frame.contentWindow.performance.getEntriesByType('resource').some((entry) => entry.name.endsWith(path) && entry.responseEnd > 0)
  )) {
    if (performance.now() > deadline) throw new Error('Opening data did not finish loading');
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return frame.contentDocument;
}

try {
  localStorage.removeItem(key);
  let app = await load();
  const change = (selector, value) => {
    const select = app.querySelector(selector);
    select.value = value;
    select.dispatchEvent(new frame.contentWindow.Event('change', { bubbles: true }));
  };
  assert(app.querySelector('#board').dataset.theme === 'sage', 'The existing board theme should remain the default');
  assert(app.querySelector('#piece-style').value === 'classic', 'The existing pieces should remain the default');
  assert(app.querySelector('#piece-colors').value === 'standard', 'The existing piece colors should remain the default');
  app.querySelector('#explore-mode').click();
  app.querySelector('[data-square="e2"]').click();
  app.querySelector('[data-square="e4"]').click();
  app.querySelector('#hint-button').click();
  assert(app.querySelectorAll('.hint-arrows line').length > 0, 'Catalog hints should be available');
  const colors = new Set([frame.contentWindow.getComputedStyle(app.querySelector('.square.light')).backgroundColor]);
  for (const theme of ['wood', 'blue', 'slate', 'amber', 'plum']) {
    change('#board-theme', theme);
    colors.add(frame.contentWindow.getComputedStyle(app.querySelector('.square.light')).backgroundColor);
  }
  assert(colors.size === 6, 'Each board theme should have a distinct color');
  change('#board-theme', 'blue');
  change('#piece-style', 'modern');
  const defaultBlack = frame.contentWindow.getComputedStyle(app.querySelector('[data-square="e8"] .black-piece')).color;
  change('#piece-colors', 'burgundy');
  const burgundyBlack = frame.contentWindow.getComputedStyle(app.querySelector('[data-square="e8"] .black-piece')).color;
  assert(defaultBlack !== burgundyBlack, 'The burgundy palette should change the piece color');
  assert(app.querySelector('#board').dataset.theme === 'blue', 'Board color should change immediately');
  assert(app.querySelector('#board-progress').textContent === '1 PLY', 'Changing appearance must not restart the game');
  assert(app.querySelectorAll('.hint-arrows line').length > 0, 'Changing appearance must preserve hints');
  assert(app.querySelectorAll('.piece-vector use').length === 32, 'Modern pieces should render for both sides');
  assert(app.querySelector('[data-square="e4"]').getAttribute('aria-label') === 'e4, white pawn', 'Piece labels should remain accessible');
  const saved = JSON.parse(localStorage.getItem(key));
  assert(saved.theme === 'blue' && saved.pieces === 'modern' && saved.pieceColors === 'burgundy', 'All appearance choices should be saved');
  app = await load();
  assert(app.querySelector('#board-theme').value === 'blue' && app.querySelector('#piece-style').value === 'modern' && app.querySelector('#piece-colors').value === 'burgundy', 'Appearance should survive reload');
  assert(app.querySelector('[data-square="e1"] use').getAttribute('href') === './icons/pieces.svg#k', 'Saved modern pieces should render after reload');
  change('#piece-style', 'minimal');
  assert(app.querySelectorAll('.piece-vector use').length === 32, 'Minimal pieces should render for both sides');
  assert(app.querySelector('[data-square="e1"] use').getAttribute('href') === './icons/pieces.svg#minimal-k', 'Minimal pieces should use their own artwork');
  app = await load();
  assert(app.querySelector('#piece-style').value === 'minimal', 'Minimal pieces should survive reload');
  app.querySelector('#explore-mode').click();
  app.querySelector('#flip-button').click();
  assert(app.querySelector('[data-square="e1"] use').getAttribute('href') === './icons/pieces.svg#minimal-k', 'Flipping must retain piece appearance');
  const response = await fetch('../icons/pieces.svg');
  if (!response.ok) throw new Error(`Piece artwork request failed: ${response.status}`);
  const sprite = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
  assert(!sprite.querySelector('parsererror'), 'Piece artwork should be valid SVG');
  for (const style of ['geometric', 'rounded']) {
    change('#piece-style', style);
    assert(app.querySelectorAll('.piece-vector use').length === 32, `${style} pieces should render for both sides`);
    for (const [square, type] of [['e1', 'k'], ['d1', 'q'], ['a1', 'r'], ['c1', 'b'], ['b1', 'n'], ['a2', 'p']]) {
      assert(sprite.getElementById(`${style}-${type}`), `${style} ${type} artwork should exist`);
      assert(app.querySelector(`[data-square="${square}"] use`).getAttribute('href') === `./icons/pieces.svg#${style}-${type}`, `${style} should use its own ${type} artwork`);
    }
  }
  change('#board-theme', 'plum');
  change('#piece-colors', 'navy');
  assert(frame.contentWindow.getComputedStyle(app.querySelector('[data-square="e8"] .black-piece')).color !== burgundyBlack, 'The navy palette should have a distinct piece color');
  app = await load();
  assert(app.querySelector('#board-theme').value === 'plum' && app.querySelector('#piece-style').value === 'rounded' && app.querySelector('#piece-colors').value === 'navy', 'New appearance choices should survive reload');
  change('#piece-style', 'classic');
  assert(frame.contentWindow.getComputedStyle(app.querySelector('[data-square="e8"] .black-piece')).color === 'rgb(24, 62, 104)', 'Piece colors should also apply to classic pieces');
  localStorage.setItem(key, '{"theme":"blue","pieces":"modern"}');
  app = await load();
  assert(app.querySelector('#board-theme').value === 'blue' && app.querySelector('#piece-style').value === 'modern' && app.querySelector('#piece-colors').value === 'standard', 'Older saved appearance should retain its style and use standard colors');
  localStorage.setItem(key, '{"theme":"wood","pieces":"letters"}');
  app = await load();
  assert(app.querySelector('#board-theme').value === 'wood' && app.querySelector('#piece-style').value === 'classic', 'Retired letter pieces should become classic without changing the board theme');
  assert(JSON.parse(localStorage.getItem(key)).pieces === 'classic', 'The migrated piece selection should be saved');
  assert(app.querySelector('[data-square="e1"] .piece').textContent === '♔', 'Migrated pieces should render as classic');
  assert(!app.querySelector('#piece-style option[value="letters"]'), 'Letter pieces should not be offered');
  localStorage.setItem(key, '{"theme":"wood","pieces":"modern","pieceColors":"invalid"}');
  app = await load();
  assert(app.querySelector('#piece-colors').value === 'standard' && !app.querySelector('#app-notice').hidden, 'Invalid piece colors should be reported and use defaults');
  localStorage.setItem(key, '{"theme":"invalid","pieces":"modern"}');
  app = await load();
  assert(app.querySelector('#board-theme').value === 'sage' && app.querySelector('#piece-style').value === 'classic', 'Invalid saved settings should use defaults');
  assert(!app.querySelector('#app-notice').hidden, 'Invalid saved settings should be reported');
  frame.hidden = false;
  frame.style.cssText = 'position: fixed; visibility: hidden; border: 0; width: 1024px; height: 600px';
  await new Promise((resolve) => frame.contentWindow.requestAnimationFrame(resolve));
  const brandIcon = app.querySelector('.brand-mark');
  await brandIcon.decode();
  assert(brandIcon.getBoundingClientRect().width === 40, 'The app icon should fit the desktop header');
  const board = app.querySelector('#board').getBoundingClientRect();
  const actions = app.querySelector('.action-row').getBoundingClientRect();
  const piece = app.querySelector('.piece').getBoundingClientRect();
  const square = app.querySelector('.square').getBoundingClientRect();
  assert(board.top >= 0 && board.bottom <= frame.contentWindow.innerHeight, 'The board should fit a short desktop landscape viewport');
  assert(actions.bottom <= frame.contentWindow.innerHeight, 'Board controls should fit below the board');
  assert(piece.width <= square.width && piece.height <= square.height, 'Classic pieces should fit their squares on a resized board');
  frame.style.width = '1366px';
  frame.style.height = '768px';
  await new Promise((resolve) => frame.contentWindow.requestAnimationFrame(resolve));
  assert(app.querySelector('#board').getBoundingClientRect().bottom <= frame.contentWindow.innerHeight, 'The board should fit a typical laptop viewport');
  assert(app.querySelector('.action-row').getBoundingClientRect().bottom <= frame.contentWindow.innerHeight, 'Board controls should fit a typical laptop viewport');
  frame.style.width = '390px';
  frame.style.height = '844px';
  await new Promise((resolve) => frame.contentWindow.requestAnimationFrame(resolve));
  assert(app.querySelector('#board').getBoundingClientRect().width > 350, 'The phone board should continue to use the available width');
  assert(brandIcon.getBoundingClientRect().width === 34, 'The app icon should fit the phone header');
  frame.style.width = '375px';
  frame.style.height = '667px';
  app.querySelector('#challenge-mode').click();
  await new Promise((resolve) => frame.contentWindow.requestAnimationFrame(resolve));
  const track = app.querySelector('#challenge-track').getBoundingClientRect();
  const line = app.querySelector('#challenge-line').getBoundingClientRect();
  assert(track.bottom <= frame.contentWindow.innerHeight && line.bottom <= frame.contentWindow.innerHeight, 'Challenge choices should fit a short portrait viewport without scrolling');
  assert(Math.abs(track.top - line.top) < 1 && track.height >= 40 && line.height >= 40, 'Portrait challenge choices should remain usable side by side');
  assert(app.querySelector('#board').getBoundingClientRect().width >= 330, 'The compact layout should preserve the playable board size');
  app.querySelector('#playback-button').click();
  const source = app.querySelector('#playback-source');
  source.value = '0';
  source.dispatchEvent(new frame.contentWindow.Event('change', { bubbles: true }));
  frame.style.width = '320px';
  frame.style.height = '568px';
  await new Promise((resolve) => frame.contentWindow.requestAnimationFrame(resolve));
  const dialog = app.querySelector('#playback-dialog').getBoundingClientRect();
  const playbackButtons = [...app.querySelectorAll('.playback-controls button')].map((button) => button.getBoundingClientRect());
  assert(playbackButtons.every((button) => button.bottom <= dialog.bottom && button.height >= 44), 'Playback controls should fit and remain touch-sized on a small portrait screen');
  assert(app.documentElement.scrollWidth <= app.documentElement.clientWidth, 'The portrait layout should not overflow horizontally');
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
