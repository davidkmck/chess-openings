import { Chess } from './vendor/chess.js';
import { catalogMoves, identifyPosition } from './catalog-builder.js';
import { chooseCatalogMove } from './opening-frequency.js';
import { openings } from './openings.js';
import { scorePractice, readProgress, recordPractice } from './scoring.js';
import { variationsFor } from './variations.js';
import { initPlayback } from './playback.js';

const $ = (id) => document.getElementById(id);
const files = 'abcdefgh';
const pieces = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
};
const pieceNames = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const storageKey = 'first-move-progress-v1';
const appearanceKey = 'first-move-appearance-v1';
const sessionKey = 'first-move-sessions-v1';
let progress = {};
let opening = openings[0];
let mode = 'play';
let game = new Chess();
let flipped = false;
let selected = null;
let hinted = false;
let mistakes = 0;
let completed = false;
let state = 'turn';
let timer;
let installPrompt;
let catalog = null;
let catalogFailed = false;
let frequencies = null;
let frequenciesFailed = false;
let recognition = [];
let pendingPromotion = null;
let turnTimes = [];
let turnElapsed = 0;
let turnStarted = null;
let hintedTurns = 0;
let matchingVariations = [];
let challengeTrack = 'play';
let challengeLine = 'auto';
let engineMode = false;
let engineWorker = null;
let playResult = null;
let sessions = {};
let sessionReady = false;
let pendingPlayRestore = null;

function variationIds(item) {
  return variationsFor(item).map((variation) => variation.id);
}

function openingProgress(item, track = 'play') {
  const saved = track === 'play' ? progress[item.id] : progress[item.id]?.face;
  return readProgress(saved, variationIds(item), track === 'play' && item.id !== 'kings-gambit');
}

function challengeColor(item = opening, track = challengeTrack) {
  return track === 'play' ? item.color : item.color === 'w' ? 'b' : 'w';
}

function recommendedVariation(variations = matchingVariations) {
  const current = openingProgress(opening, challengeTrack);
  return variations.find((variation) => !current.masteredVariations.includes(variation.id))
    || variations.find((variation) => !current.unassistedVariations.includes(variation.id))
    || variations[current.finishes % variations.length];
}

function challengeMoves() {
  const index = game.history().length;
  const moves = new Map();
  for (const variation of matchingVariations) {
    const move = variation.moves[index];
    if (move) moves.set(move[0] + move[1], { from: move[0], to: move[1], san: move[2], note: move[3] });
  }
  return [...moves.values()];
}

function resumeTurnClock() {
  if (mode === 'challenge' && (state === 'turn' || state === 'incorrect' || state === 'unsupported') && !document.hidden && !$('playback-dialog').open && turnStarted === null) {
    turnStarted = performance.now();
  }
}

function pauseTurnClock() {
  if (turnStarted !== null) {
    turnElapsed += performance.now() - turnStarted;
    turnStarted = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pauseTurnClock();
    saveSession();
  }
  else resumeTurnClock();
});
window.addEventListener('pagehide', () => {
  pauseTurnClock();
  saveSession();
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) resumeTurnClock();
});

function notice(message) {
  $('app-notice').textContent = message;
  $('app-notice').hidden = false;
}

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) progress = saved;
  else notice('Saved progress could not be read. New progress will start from zero.');
} catch (error) {
  console.error('Unable to read saved progress:', error);
  notice('Saved progress is unavailable. Practice still works, but progress may not be saved.');
}

function saveProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch (error) {
    console.error('Unable to save progress:', error);
    notice('Your progress could not be saved on this device.');
  }
}

function loadAppearance() {
  let migrated = false;
  try {
    const stored = localStorage.getItem(appearanceKey);
    if (stored !== null) {
      const saved = JSON.parse(stored);
      const theme = $('board-theme');
      const style = $('piece-style');
      const colors = $('piece-colors');
      if (!saved || !Array.from(theme.options).some((option) => option.value === saved.theme)
        || (saved.pieces !== 'letters' && !Array.from(style.options).some((option) => option.value === saved.pieces))
        || (saved.pieceColors !== undefined && !Array.from(colors.options).some((option) => option.value === saved.pieceColors))) {
        throw new Error('Invalid appearance settings.');
      }
      theme.value = saved.theme;
      migrated = saved.pieces === 'letters';
      style.value = migrated ? 'classic' : saved.pieces;
      if (saved.pieceColors !== undefined) colors.value = saved.pieceColors;
    }
  } catch (error) {
    console.error('Unable to read board appearance:', error);
    notice('Saved board appearance is unavailable. Using the default appearance.');
  }
  $('board').dataset.theme = $('board-theme').value;
  $('board').dataset.pieceColors = $('piece-colors').value;
  if (migrated) saveAppearance();
}

function saveAppearance() {
  try {
    localStorage.setItem(appearanceKey, JSON.stringify({ theme: $('board-theme').value, pieces: $('piece-style').value, pieceColors: $('piece-colors').value }));
  } catch (error) {
    console.error('Unable to save board appearance:', error);
    notice('Board appearance could not be saved on this device.');
  }
}

function updateAppearance() {
  $('board').dataset.theme = $('board-theme').value;
  $('board').dataset.pieceColors = $('piece-colors').value;
  render();
  saveAppearance();
}

function saveSession() {
  if (!sessionReady) return;
  if (!(mode === 'play' && pendingPlayRestore)) {
    sessions[mode] = {
      moves: game.history(),
      flipped,
      selected,
      hinted,
      state,
      openingId: opening.id,
      challengeTrack,
      challengeLine,
      mistakes,
      hintedTurns,
      turnTimes: [...turnTimes],
      turnElapsed: turnElapsed + (turnStarted === null ? 0 : performance.now() - turnStarted),
      completed,
      engineMode,
      engineDepth: $('engine-depth').value,
      playResult,
      pendingPromotion,
      dialogs: {
        catalog: $('catalog-dialog').open,
        result: $('result-dialog').open,
        completion: $('completion-dialog').open,
        promotion: $('promotion-dialog').open
      },
      completion: completed ? Object.fromEntries(
        ['name', 'score', 'details', 'record', 'mastery'].map((part) => [part, $(`completion-${part}`).textContent])
      ) : null
    };
  }
  try {
    localStorage.setItem(sessionKey, JSON.stringify({ version: 1, activeMode: mode, sessions }));
  } catch (error) {
    console.error('Unable to save session:', error);
    notice('Your current session could not be saved on this device.');
  }
}

function loadSessions() {
  try {
    const stored = localStorage.getItem(sessionKey);
    if (stored === null) return 'play';
    const saved = JSON.parse(stored);
    if (!saved || saved.version !== 1 || !['play', 'explore', 'challenge'].includes(saved.activeMode)
      || !saved.sessions || typeof saved.sessions !== 'object' || Array.isArray(saved.sessions)) {
      throw new Error('Invalid saved sessions.');
    }
    sessions = saved.sessions;
    return saved.activeMode;
  } catch (error) {
    console.error('Unable to read saved sessions:', error);
    notice('Saved sessions could not be read. Starting a new session.');
    sessions = {};
    return 'play';
  }
}

function decodeSession(savedMode, snapshot) {
  const states = {
    play: ['turn', 'illegal', 'opponent', 'loading', 'catalog-error', 'catalog-end', 'engine-error', 'gameover'],
    explore: ['turn', 'illegal'],
    challenge: ['turn', 'incorrect', 'unsupported', 'opponent', 'complete', 'error']
  };
  const validNumber = (value) => Number.isFinite(value) && value >= 0;
  if (!snapshot || typeof snapshot !== 'object' || !Array.isArray(snapshot.moves)
    || snapshot.moves.some((move) => typeof move !== 'string')
    || typeof snapshot.flipped !== 'boolean' || typeof snapshot.hinted !== 'boolean'
    || !states[savedMode].includes(snapshot.state)
    || !Number.isSafeInteger(snapshot.mistakes) || snapshot.mistakes < 0
    || !Number.isSafeInteger(snapshot.hintedTurns) || snapshot.hintedTurns < 0
    || !Array.isArray(snapshot.turnTimes) || !snapshot.turnTimes.every(validNumber)
    || !validNumber(snapshot.turnElapsed) || typeof snapshot.completed !== 'boolean'
    || typeof snapshot.engineMode !== 'boolean' || !['1', '2'].includes(snapshot.engineDepth)
    || !snapshot.dialogs || ['catalog', 'result', 'completion', 'promotion'].some((key) => typeof snapshot.dialogs[key] !== 'boolean')) {
    throw new Error('Invalid session data.');
  }
  const restoredGame = new Chess();
  for (const move of snapshot.moves) restoredGame.move(move);
  const restoredOpening = openings.find((item) => item.id === snapshot.openingId);
  if (!restoredOpening) throw new Error('Unknown challenge opening.');
  const restoredTrack = snapshot.challengeTrack === undefined ? 'play' : snapshot.challengeTrack;
  const restoredLine = snapshot.challengeLine === undefined ? 'auto' : snapshot.challengeLine;
  if (!['play', 'face'].includes(restoredTrack)
    || (restoredLine !== 'auto' && !variationsFor(restoredOpening).some((variation) => variation.id === restoredLine))) {
    throw new Error('Invalid challenge selection.');
  }
  if (snapshot.selected !== null && (typeof snapshot.selected !== 'string'
    || !/^[a-h][1-8]$/.test(snapshot.selected) || restoredGame.get(snapshot.selected)?.color !== restoredGame.turn())) {
    throw new Error('Invalid selected square.');
  }
  if (snapshot.pendingPromotion !== null && (!snapshot.pendingPromotion || snapshot.pendingPromotion.from !== snapshot.selected
    || !restoredGame.moves({ square: snapshot.selected, verbose: true }).some((move) =>
      move.to === snapshot.pendingPromotion.to && move.promotion))) {
    throw new Error('Invalid pending promotion.');
  }
  if (snapshot.dialogs.promotion !== (snapshot.pendingPromotion !== null)) throw new Error('Invalid promotion dialog.');
  if (snapshot.playResult !== null && (!snapshot.playResult || typeof snapshot.playResult.won !== 'boolean'
    || typeof snapshot.playResult.title !== 'string' || typeof snapshot.playResult.description !== 'string')) {
    throw new Error('Invalid game result.');
  }
  if ((savedMode !== 'challenge' && snapshot.completed)
    || (snapshot.dialogs.completion && (savedMode !== 'challenge' || !snapshot.completed))) {
    throw new Error('Invalid completion state.');
  }
  let restoredVariations = [];
  if (savedMode === 'challenge') {
    restoredVariations = variationsFor(restoredOpening).filter((variation) =>
      (restoredLine === 'auto' || variation.id === restoredLine)
      && snapshot.moves.every((move, index) => variation.moves[index]?.[2] === move));
    const color = challengeColor(restoredOpening, restoredTrack);
    const ownMoves = restoredGame.history({ verbose: true }).filter((move) => move.color === color).length;
    if (!restoredVariations.length || snapshot.turnTimes.length !== ownMoves
      || snapshot.completed !== (snapshot.state === 'complete')
      || (snapshot.completed && snapshot.moves.length !== restoredVariations[0].moves.length)
      || (!snapshot.completed && snapshot.moves.length >= restoredVariations[0].moves.length)
      || (snapshot.state === 'opponent' && restoredGame.turn() === color)
      || (['turn', 'incorrect', 'unsupported'].includes(snapshot.state) && restoredGame.turn() !== color)
      || (snapshot.completed && (!snapshot.completion
        || ['name', 'score', 'details', 'record', 'mastery'].some((part) => typeof snapshot.completion[part] !== 'string')))) {
      throw new Error('Invalid challenge session.');
    }
  }
  return { game: restoredGame, opening: restoredOpening, variations: restoredVariations, track: restoredTrack, line: restoredLine };
}

function closeSessionDialogs() {
  pendingPromotion = null;
  for (const id of ['catalog-dialog', 'result-dialog', 'completion-dialog', 'promotion-dialog']) {
    if ($(id).open) $(id).close();
  }
}

function restoreSession(nextMode) {
  const snapshot = sessions[nextMode];
  if (!snapshot) return false;
  let restored;
  try {
    restored = decodeSession(nextMode, snapshot);
  } catch (error) {
    console.error(`Unable to restore ${nextMode} session:`, error);
    notice(`The saved ${nextMode} session could not be restored. Starting a new one.`);
    delete sessions[nextMode];
    return false;
  }
  clearTimeout(timer);
  stopEngine();
  pauseTurnClock();
  closeSessionDialogs();
  mode = nextMode;
  game = restored.game;
  opening = restored.opening;
  matchingVariations = restored.variations;
  challengeTrack = restored.track;
  challengeLine = restored.line;
  flipped = snapshot.flipped;
  selected = snapshot.selected;
  hinted = snapshot.hinted;
  state = snapshot.state;
  mistakes = snapshot.mistakes;
  hintedTurns = snapshot.hintedTurns;
  turnTimes = [...snapshot.turnTimes];
  turnElapsed = snapshot.turnElapsed;
  turnStarted = null;
  completed = snapshot.completed;
  engineMode = snapshot.engineMode;
  $('engine-depth').value = snapshot.engineDepth;
  $('catalog-depth').value = snapshot.engineDepth;
  playResult = snapshot.playResult;
  pendingPromotion = snapshot.pendingPromotion;
  recognition = [];
  if (catalog) rebuildRecognition();
  if (completed) {
    for (const part of ['name', 'score', 'details', 'record', 'mastery']) {
      $(`completion-${part}`).textContent = snapshot.completion[part];
    }
  }
  $('menu').open = false;
  renderMenu();
  if (mode === 'play') {
    pendingPlayRestore = snapshot;
    resumePlay();
  } else {
    pendingPlayRestore = null;
    resumeTurnClock();
    render();
    if (mode === 'challenge' && state === 'opponent') scheduleOpponent();
    if (snapshot.dialogs.completion) $('completion-dialog').showModal();
    if (snapshot.dialogs.promotion) $('promotion-dialog').showModal();
    saveSession();
  }
  return true;
}

function switchMode(nextMode, nextOpening = null) {
  if (mode === nextMode && (!nextOpening || opening.id === nextOpening.id)) {
    $('menu').open = false;
    return;
  }
  pauseTurnClock();
  saveSession();
  const snapshot = sessions[nextMode];
  if ((!nextOpening || snapshot?.openingId === nextOpening.id) && restoreSession(nextMode)) return;
  if (nextOpening) {
    opening = nextOpening;
    challengeLine = 'auto';
  }
  start(nextMode, nextMode === 'play');
}

function masteryStar(mastery, track = '') {
  const star = document.createElement('span');
  star.className = `mastery-star${mastery === 'half' ? ' half' : ''}`;
  star.textContent = mastery === 'half' ? '☆' : '★';
  star.setAttribute('aria-label', `${track ? `${track} ` : ''}${mastery === 'half' ? 'half-star mastery' : 'full-star mastery'}`);
  return star;
}

function renderMenu() {
  $('challenge-mode').setAttribute('aria-pressed', String(mode === 'challenge'));
  $('explore-mode').setAttribute('aria-pressed', String(mode === 'explore'));
  $('play-mode').setAttribute('aria-pressed', String(mode === 'play'));
  const list = $('opening-list');
  list.replaceChildren();
  for (const item of openings) {
    const played = openingProgress(item, 'play');
    const faced = openingProgress(item, 'face');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'opening-card';
    button.setAttribute('aria-pressed', String(mode === 'challenge' && item.id === opening.id));
    const label = document.createElement('span');
    label.textContent = item.name;
    const detail = document.createElement('small');
    detail.append(`PLAY ${played.masteredVariations.length}/${variationIds(item).length} `);
    if (played.mastery) detail.append(masteryStar(played.mastery, 'Play'));
    else detail.append('—');
    detail.append(` · FACE ${faced.masteredVariations.length}/${variationIds(item).length} `);
    if (faced.mastery) detail.append(masteryStar(faced.mastery, 'Face'));
    else detail.append('—');
    button.append(label, detail);
    button.addEventListener('click', () => {
      switchMode('challenge', item);
      $('menu').querySelector('summary').focus({ preventScroll: true });
    });
    list.append(button);
  }
}

function start(nextMode, preserveOrientation = false) {
  clearTimeout(timer);
  stopEngine();
  pauseTurnClock();
  pendingPlayRestore = null;
  engineMode = false;
  playResult = null;
  closeSessionDialogs();
  mode = nextMode;
  if (!preserveOrientation) flipped = mode === 'challenge' && challengeColor() === 'b';
  game = new Chess();
  selected = null;
  hinted = false;
  mistakes = 0;
  turnTimes = [];
  turnElapsed = 0;
  turnStarted = null;
  hintedTurns = 0;
  completed = false;
  recognition = [];
  matchingVariations = mode === 'challenge'
    ? variationsFor(opening).filter((variation) => challengeLine === 'auto' || variation.id === challengeLine)
    : [];
  state = mode === 'challenge' && challengeColor() === 'b' ? 'opponent' : 'turn';
  resumeTurnClock();
  $('menu').open = false;
  renderMenu();
  if (mode === 'play') syncPlayTurn();
  else {
    render();
    if (state === 'opponent') scheduleOpponent();
  }
}

function playerColor() {
  return flipped ? 'b' : 'w';
}

function stopEngine() {
  if (engineWorker) {
    engineWorker.terminate();
    engineWorker = null;
  }
}

function engineFailure(error) {
  stopEngine();
  console.error('Unable to play the engine move:', error);
  notice('The chess engine could not make a move. Retry, undo, or restart.');
  state = 'engine-error';
  render();
}

function scheduleEngine() {
  let worker;
  try {
    worker = new Worker(new URL('./engine-worker.js', import.meta.url), { type: 'module' });
  } catch (error) {
    engineFailure(error);
    return;
  }
  engineWorker = worker;
  worker.addEventListener('message', (event) => {
    if (engineWorker !== worker || mode !== 'play' || !engineMode || state !== 'opponent' || game.turn() === playerColor()) return;
    if (event.data.error || !event.data.move) {
      engineFailure(new Error(event.data.error || 'No engine move was returned.'));
      return;
    }
    stopEngine();
    try {
      game.move(event.data.move);
    } catch (error) {
      engineFailure(error);
      return;
    }
    selected = null;
    hinted = false;
    updateRecognition();
    syncPlayTurn();
  });
  worker.addEventListener('error', (event) => {
    if (engineWorker !== worker) return;
    event.preventDefault();
    engineFailure(new Error(event.message || 'Engine worker failed.'));
  });
  worker.addEventListener('messageerror', () => {
    if (engineWorker === worker) engineFailure(new Error('Engine response could not be read.'));
  });
  try {
    worker.postMessage({ history: game.history(), depth: Number($('engine-depth').value) });
  } catch (error) {
    engineFailure(error);
  }
}

function showCatalogDialog() {
  const match = recognition[recognition.length - 1];
  $('catalog-kicker').textContent = match?.matched ? 'CATALOGUED LINE COMPLETE' : 'OUTSIDE THE CATALOG';
  $('catalog-title').textContent = match?.matched ? 'Opening line complete!' : 'Beyond the catalog';
  $('catalog-description').textContent = match?.matched
    ? `${match.name ? `${match.name.name}: ` : ''}there are no more catalogued moves here. Continue against a basic chess engine or restart.`
    : `${match?.name ? `Last identified: ${match.name.name}. ` : ''}This position is not in the catalog; that does not mean your move was bad. Continue against a basic chess engine or restart.`;
  $('catalog-undo').disabled = $('undo-button').disabled;
  if (!$('catalog-dialog').open) $('catalog-dialog').showModal();
  saveSession();
}

function getPlayResult() {
  if (game.isCheckmate()) {
    const winner = game.turn() === 'w' ? 'Black' : 'White';
    const won = game.turn() !== playerColor();
    return {
      won,
      title: won ? 'Checkmate! You win!' : 'Checkmate.',
      description: `${winner} wins by checkmate.${won ? ' Brilliant finish!' : ' The computer wins this game.'}`
    };
  }
  const reason = game.isStalemate() ? 'Stalemate'
    : game.isInsufficientMaterial() ? 'Insufficient material'
    : game.isThreefoldRepetition() ? 'Threefold repetition'
    : game.isDrawByFiftyMoves() ? 'Fifty-move rule' : 'Draw';
  return { won: false, title: 'Game drawn.', description: `${reason}.` };
}

function showResultDialog() {
  $('result-title').textContent = playResult.title;
  $('result-description').textContent = playResult.description;
  $('result-mark').textContent = playResult.won ? '★' : '♞';
  $('result-dialog').classList.toggle('victory', playResult.won);
  if (!$('result-dialog').open) $('result-dialog').showModal();
  saveSession();
}

function syncPlayTurn({ showCatalog = true, showResult = true } = {}) {
  clearTimeout(timer);
  stopEngine();
  let finished = false;
  if (!catalog) state = catalogFailed ? 'catalog-error' : 'loading';
  else if (!frequencies && !frequenciesFailed) state = 'loading';
  else if (game.isGameOver()) {
    state = 'gameover';
    if (!playResult) {
      playResult = getPlayResult();
      finished = true;
    }
  }
  else if (!engineMode && !catalogMoves(catalog, game).length) state = 'catalog-end';
  else if (game.turn() === playerColor()) state = 'turn';
  else {
    state = 'opponent';
    if (engineMode) scheduleEngine();
    else timer = setTimeout(() => {
      if (mode !== 'play' || state !== 'opponent' || game.turn() === playerColor()) return;
      const moves = catalogMoves(catalog, game);
      if (!moves.length) {
        syncPlayTurn();
        return;
      }
      const history = game.history().join(' ') || 'start';
      const move = chooseCatalogMove(moves, frequencies?.counts[history]);
      game.move({ from: move.from, to: move.to, ...(move.promotion ? { promotion: move.promotion } : {}) });
      selected = null;
      hinted = false;
      updateRecognition();
      syncPlayTurn();
    }, 450);
  }
  if (state !== 'gameover') {
    playResult = null;
    if ($('result-dialog').open) $('result-dialog').close();
  }
  render();
  if (state === 'catalog-end' && showCatalog) showCatalogDialog();
  else if (state !== 'catalog-end' && $('catalog-dialog').open) $('catalog-dialog').close();
  if (finished && showResult) showResultDialog();
}

function resumePlay() {
  if (!pendingPlayRestore) {
    syncPlayTurn();
    return;
  }
  if (!catalog || (!frequencies && !frequenciesFailed)) {
    state = catalogFailed ? 'catalog-error' : 'loading';
    render();
    return;
  }
  const snapshot = pendingPlayRestore;
  pendingPlayRestore = null;
  if (snapshot.state === 'engine-error') {
    state = 'engine-error';
    notice('The chess engine could not make a move. Retry, undo, or restart.');
    render();
  } else {
    syncPlayTurn({ showCatalog: snapshot.dialogs.catalog, showResult: false });
    if (snapshot.state === 'illegal' && state === 'turn') {
      state = 'illegal';
      render();
    }
    if (state === 'gameover' && snapshot.dialogs.result) showResultDialog();
  }
  if (snapshot.dialogs.promotion) $('promotion-dialog').showModal();
  saveSession();
}

function scheduleOpponent() {
  timer = setTimeout(() => {
    const index = game.history().length;
    const move = recommendedVariation().moves[index];
    matchingVariations = matchingVariations.filter((variation) =>
      variation.moves[index]?.[0] === move[0] && variation.moves[index]?.[1] === move[1]);
    try {
      game.move({ from: move[0], to: move[1] });
    } catch (error) {
      console.error('Invalid challenge move:', error);
      state = 'error';
      notice('This challenge contains an invalid move and cannot continue.');
      render();
      return;
    }
    if (game.history().length === matchingVariations[0].moves.length) finish();
    else {
      state = 'turn';
      resumeTurnClock();
      render();
    }
  }, 450);
}

function finish() {
  if (!completed) {
    completed = true;
    const previous = openingProgress(opening, challengeTrack);
    const variation = matchingVariations[0];
    const ids = variationIds(opening);
    const score = scorePractice(turnTimes, mistakes, hintedTurns);
    const result = recordPractice(previous, score, mistakes, hintedTurns, variation.id, ids, false);
    const saved = progress[opening.id];
    const existing = saved && typeof saved === 'object' ? saved : { finishes: saved };
    progress[opening.id] = challengeTrack === 'play'
      ? { ...result, ...(existing.face ? { face: existing.face } : {}) }
      : { ...existing, face: result };
    const current = openingProgress(opening, challengeTrack);
    saveProgress();
    renderMenu();
    $('completion-name').textContent = `${challengeTrack === 'play' ? 'Play' : 'Face'} ${opening.name} · ${variation.name}`;
    $('completion-score').textContent = `${score} / 1000`;
    $('completion-details').textContent = `${mistakes} ${mistakes === 1 ? 'retry' : 'retries'} · ${hintedTurns} ${hintedTurns === 1 ? 'hinted turn' : 'hinted turns'}`;
    $('completion-record').textContent = previous.bestScore === null ? 'Your first best score!' : score > previous.bestScore ? 'New personal best!' : `Personal best: ${previous.bestScore}`;
    $('completion-mastery').textContent = current.mastery === 'full'
      ? (previous.mastery === 'full' ? 'Full-star mastery retained!' : 'Full-star mastery unlocked!')
      : current.mastery === 'half'
        ? (previous.mastery === 'half' ? 'Half-star mastery retained. Complete each line without hints for a full star.' : 'Half-star mastery unlocked! Complete each line without hints for a full star.')
        : `${current.masteredVariations.length} / ${ids.length} variations completed without mistakes${mistakes === 0 && hintedTurns === 0 ? ' — no hints on this line!' : ''}`;
  }
  state = 'complete';
  render();
  $('completion-dialog').showModal();
  saveSession();
}

function updateRecognition() {
  if (!catalog) return;
  const previous = recognition.length ? recognition[recognition.length - 1].name : null;
  recognition.push(identifyPosition(catalog, game, previous));
}

function rebuildRecognition() {
  recognition = [];
  const replay = new Chess();
  for (const san of game.history()) {
    replay.move(san);
    const previous = recognition.length ? recognition[recognition.length - 1].name : null;
    recognition.push(identifyPosition(catalog, replay, previous));
  }
}

function playMove(from, to, promotion) {
  if (mode === 'challenge') {
    pauseTurnClock();
    turnTimes.push(turnElapsed);
    turnElapsed = 0;
  }
  game.move({ from, to, ...(promotion ? { promotion } : {}) });
  selected = null;
  hinted = false;
  if (mode === 'explore' || mode === 'play') {
    updateRecognition();
    if (mode === 'play') syncPlayTurn();
    else {
      state = 'turn';
      render();
    }
  } else if (game.history().length === matchingVariations[0].moves.length) {
    finish();
  } else {
    state = 'opponent';
    render();
    scheduleOpponent();
  }
}

function selectSquare(square) {
  if (state === 'opponent' || state === 'complete' || state === 'error' || pendingPromotion) return;
  if (mode === 'play' && state !== 'turn' && state !== 'illegal') return;
  const piece = game.get(square);
  if (selected === square) {
    selected = null;
  } else if (piece && piece.color === game.turn()) {
    selected = square;
  } else if (selected) {
    if (mode === 'challenge') {
      const index = game.history().length;
      const next = matchingVariations.filter((variation) =>
        variation.moves[index]?.[0] === selected && variation.moves[index]?.[1] === square);
      if (next.length) {
        matchingVariations = next;
        playMove(selected, square);
        return;
      }
      const legal = game.moves({ square: selected, verbose: true }).some((move) => move.to === square);
      if (!legal) mistakes++;
      selected = null;
      state = legal ? 'unsupported' : 'incorrect';
      render();
      return;
    }
    const moves = game.moves({ square: selected, verbose: true }).filter((move) => move.to === square);
    if (!moves.length) {
      state = 'illegal';
      render();
      return;
    }
    if (moves.some((move) => move.promotion)) {
      pendingPromotion = { from: selected, to: square };
      $('promotion-dialog').showModal();
      saveSession();
      return;
    }
    playMove(selected, square);
    return;
  }
  state = 'turn';
  render();
}

function renderBoard(hints) {
  const board = $('board');
  const focusedSquare = board.contains(document.activeElement) ? document.activeElement.dataset.square : null;
  board.replaceChildren();
  const ranks = flipped ? '12345678' : '87654321';
  const columns = flipped ? [...files].reverse().join('') : files;
  const history = game.history({ verbose: true });
  const last = history[history.length - 1];
  const legal = mode !== 'challenge' && selected ? game.moves({ square: selected, verbose: true }).map((move) => move.to) : [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = columns[col] + ranks[row];
      const piece = game.get(square);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.square = square;
      const light = (files.indexOf(square[0]) + Number(square[1])) % 2 === 1;
      button.className = `square ${light ? 'light' : 'dark'}${selected === square ? ' selected' : ''}${last && (last.from === square || last.to === square) ? ' last-move' : ''}${mode === 'challenge' && hinted && hints.some((move) => move.from === square) ? ' hint-square' : ''}${legal.includes(square) ? ' legal-target' : ''}${piece ? ' occupied' : ''}`;
      button.setAttribute('aria-label', `${square}${piece ? `, ${piece.color === 'w' ? 'white' : 'black'} ${pieceNames[piece.type]}` : ', empty'}`);
      button.setAttribute('aria-pressed', String(selected === square));
      if (piece) {
        const color = piece.color === 'w' ? 'white-piece' : 'black-piece';
        let glyph;
        const style = $('piece-style').value;
        if (style !== 'classic') {
          const namespace = 'http://www.w3.org/2000/svg';
          glyph = document.createElementNS(namespace, 'svg');
          glyph.setAttribute('class', `piece-vector ${color}`);
          glyph.setAttribute('viewBox', '0 0 48 48');
          const shape = document.createElementNS(namespace, 'use');
          shape.setAttribute('href', `./icons/pieces.svg#${style === 'modern' ? '' : `${style}-`}${piece.type}`);
          glyph.append(shape);
        } else {
          glyph = document.createElement('span');
          glyph.className = `piece ${color}`;
          glyph.textContent = pieces[piece.color][piece.type];
        }
        glyph.setAttribute('aria-hidden', 'true');
        button.append(glyph);
      }
      if (col === 0) {
        const rank = document.createElement('span');
        rank.className = 'coordinate rank';
        rank.textContent = ranks[row];
        button.append(rank);
      }
      if (row === 7) {
        const file = document.createElement('span');
        file.className = 'coordinate file';
        file.textContent = columns[col];
        button.append(file);
      }
      button.addEventListener('click', () => selectSquare(square));
      board.append(button);
    }
  }
  if (hints.length) {
    const namespace = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(namespace, 'svg');
    svg.setAttribute('class', 'hint-arrows');
    svg.setAttribute('viewBox', '0 0 8 8');
    svg.setAttribute('aria-hidden', 'true');
    const defs = document.createElementNS(namespace, 'defs');
    const marker = document.createElementNS(namespace, 'marker');
    marker.setAttribute('id', 'hint-arrowhead');
    marker.setAttribute('viewBox', '0 0 10 10');
    marker.setAttribute('refX', '9');
    marker.setAttribute('refY', '5');
    marker.setAttribute('markerWidth', '.32');
    marker.setAttribute('markerHeight', '.32');
    marker.setAttribute('markerUnits', 'userSpaceOnUse');
    marker.setAttribute('orient', 'auto');
    const arrowhead = document.createElementNS(namespace, 'path');
    arrowhead.setAttribute('d', 'M 0 0 L 10 5 L 0 10 Z');
    arrowhead.setAttribute('fill', '#b25525');
    marker.append(arrowhead);
    defs.append(marker);
    svg.append(defs);
    const drawn = new Set();
    const distance = (move) => Math.hypot(
      files.indexOf(move.to[0]) - files.indexOf(move.from[0]),
      Number(move.to[1]) - Number(move.from[1])
    );
    for (const move of [...hints].sort((a, b) => distance(b) - distance(a))) {
      const key = move.from + move.to;
      if (drawn.has(key)) continue;
      drawn.add(key);
      const x1 = columns.indexOf(move.from[0]) + .5;
      const y1 = ranks.indexOf(move.from[1]) + .5;
      const x2 = columns.indexOf(move.to[0]) + .5;
      const y2 = ranks.indexOf(move.to[1]) + .5;
      const length = Math.hypot(x2 - x1, y2 - y1);
      const dx = (x2 - x1) / length;
      const dy = (y2 - y1) / length;
      const line = document.createElementNS(namespace, 'line');
      line.setAttribute('x1', x1 + dx * .25);
      line.setAttribute('y1', y1 + dy * .25);
      line.setAttribute('x2', x2 - dx * .2);
      line.setAttribute('y2', y2 - dy * .2);
      line.setAttribute('marker-end', 'url(#hint-arrowhead)');
      line.dataset.from = move.from;
      line.dataset.to = move.to;
      svg.append(line);
    }
    board.append(svg);
  }
  if (focusedSquare) board.querySelector(`[data-square="${focusedSquare}"]`).focus({ preventScroll: true });
}

function renderPlayers() {
  const top = flipped ? 'w' : 'b';
  const bottom = flipped ? 'b' : 'w';
  const userColor = mode === 'play' ? playerColor() : challengeColor();
  const label = (color) => `${color === 'w' ? 'WHITE' : 'BLACK'}${mode !== 'explore' ? (color === userColor ? ' / YOU' : ' / COMPUTER') : ''}`;
  $('board-top-player').textContent = label(top);
  $('board-bottom-player').textContent = label(bottom);
  const active = !game.isGameOver() && (mode === 'explore'
    || (mode === 'challenge' && ['turn', 'incorrect', 'unsupported', 'opponent'].includes(state))
    || (mode === 'play' && ['turn', 'illegal', 'opponent'].includes(state)));
  for (const [id, color] of [['top-turn-indicator', top], ['bottom-turn-indicator', bottom]]) {
    const indicator = $(id);
    const visible = active && game.turn() === color;
    if (visible) {
      const turn = mode === 'explore' ? 'TO MOVE' : color === userColor ? 'YOUR TURN' : 'THINKING';
      if (indicator.textContent !== turn) indicator.textContent = turn;
      indicator.setAttribute('aria-label', `${color === 'w' ? 'White' : 'Black'}: ${turn.toLowerCase()}`);
    }
    indicator.hidden = !visible;
  }
}

function renderChallenge(history) {
  const color = challengeColor();
  const counts = matchingVariations.map((variation) => variation.moves.filter((_, i) => i % 2 === (color === 'w' ? 0 : 1)).length);
  const ownMoves = Math.max(...counts);
  const moveTotal = Math.min(...counts) === ownMoves ? String(ownMoves) : `${Math.min(...counts)}–${ownMoves}`;
  const done = history.filter((_, i) => i % 2 === (color === 'w' ? 0 : 1)).length;
  $('training-category').textContent = 'OPENING CHALLENGE';
  $('opening-name').textContent = opening.name;
  $('side-pill').textContent = `${challengeTrack === 'play' ? 'PLAY' : 'FACE'} · ${color === 'w' ? 'WHITE' : 'BLACK'}`;
  const progress = openingProgress(opening, challengeTrack);
  const best = progress.bestScore;
  $('best-score').textContent = best === null ? 'BEST —' : `BEST ${best}`;
  $('board-progress').textContent = `${done} / ${moveTotal} MOVES`;
  $('coach-label').textContent = 'YOUR PRACTICE';
  $('move-count').textContent = `${done} / ${moveTotal}`;
  $('progress-fill').style.width = `${done / ownMoves * 100}%`;
  $('progress-label').textContent = `${done} / ${moveTotal}`;
  const variationProgress = $('variation-progress');
  variationProgress.replaceChildren(`${progress.masteredVariations.length} / ${variationIds(opening).length} variations completed without mistakes · `);
  variationsFor(opening).forEach((variation, index) => {
    if (index) variationProgress.append(' / ');
    variationProgress.append(variation.name);
    if (progress.masteredVariations.includes(variation.id)) {
      variationProgress.append(' ', masteryStar(progress.unassistedVariations.includes(variation.id) ? 'full' : 'half'));
    }
  });
  $('challenge-track').value = challengeTrack;
  const lineSelect = $('challenge-line');
  lineSelect.replaceChildren();
  const automatic = document.createElement('option');
  automatic.value = 'auto';
  automatic.textContent = 'Recommended';
  lineSelect.append(automatic);
  for (const variation of variationsFor(opening)) {
    const option = document.createElement('option');
    option.value = variation.id;
    option.textContent = variation.name;
    lineSelect.append(option);
  }
  lineSelect.value = challengeLine;
  $('hint-button').disabled = state === 'opponent' || state === 'complete' || state === 'error';
  $('status-kicker').textContent = state === 'complete' ? 'LINE COMPLETE' : state === 'opponent' ? 'THEIR TURN' : state === 'error' ? 'CHALLENGE ERROR' : 'YOUR TURN';
  $('status-title').textContent = state === 'complete' ? 'Nicely played.' : state === 'opponent' ? 'Their move.' : state === 'incorrect' ? 'That move isn’t legal.' : state === 'unsupported' ? 'Outside these practice lines.' : state === 'error' ? 'Unable to continue.' : 'Find your move.';
  $('status-message').textContent = state === 'complete'
    ? `You finished the line${mistakes ? ` with ${mistakes} ${mistakes === 1 ? 'retry' : 'retries'}` : ' without a retry'}.`
    : state === 'opponent' ? 'Watch how the other side responds.'
    : state === 'incorrect' ? 'Try another move or ask for a hint.'
    : state === 'unsupported' ? 'This legal move isn’t in the practiced variations. It may still be good; no retry penalty was applied.'
    : state === 'error' ? 'Choose another challenge or restart.'
    : hinted ? `Practiced ${challengeMoves().length === 1 ? 'move' : 'moves'}: ${challengeMoves().map((move) => move.san).join(', ')}.${challengeMoves().length === 1 ? ` ${challengeMoves()[0].note}` : ''}`
    : `Suggested line: ${recommendedVariation().name}. Select a piece, then choose its destination.`;
}

function renderExplore(history) {
  const match = recognition[recognition.length - 1];
  $('training-category').textContent = mode === 'play' ? 'PLAY OPENINGS' : 'EXPLORE OPENINGS';
  $('opening-name').textContent = mode === 'play' ? 'Play the catalog' : 'Play both sides';
  $('side-pill').textContent = mode === 'play' ? `PLAYING ${playerColor() === 'w' ? 'WHITE' : 'BLACK'}` : 'FREE PLAY';
  $('board-progress').textContent = `${history.length} ${history.length === 1 ? 'PLY' : 'PLIES'}`;
  $('coach-label').textContent = 'OPENING IDENTIFIER';
  $('move-count').textContent = '';
  $('undo-button').disabled = mode === 'play'
    ? !game.history({ verbose: true }).some((move) => move.color === playerColor())
    : history.length === 0;
  if (!catalog) {
    $('status-kicker').textContent = catalogFailed ? 'CATALOG UNAVAILABLE' : 'LOADING CATALOG';
    $('status-title').textContent = catalogFailed ? 'Identification unavailable.' : 'Getting ready.';
    $('status-message').textContent = catalogFailed
      ? (mode === 'play' ? 'Reconnect and reload to play against the catalog.' : 'Legal moves still work. Reconnect and reload to try again.')
      : 'Loading the offline opening catalog.';
  } else if (mode === 'play' && state === 'loading') {
    $('status-kicker').textContent = 'LOADING FREQUENCIES';
    $('status-title').textContent = 'Getting ready.';
    $('status-message').textContent = 'Loading offline opening frequencies.';
  } else if (!history.length) {
    $('status-kicker').textContent = 'YOUR BOARD';
    $('status-title').textContent = 'Make the first move.';
    $('status-message').textContent = mode === 'play' ? 'Play a move; the computer replies from the opening catalog.' : 'Play both sides. We’ll identify openings as they appear.';
  } else if (!match.matched) {
    $('status-kicker').textContent = 'OUT OF CATALOG';
    $('status-title').textContent = 'No known continuation.';
    $('status-message').textContent = `${match.name ? `Last identified: ${match.name.name}. ` : ''}This position is not in the catalog; that does not mean the move is bad. Undo to return.`;
  } else {
    $('status-kicker').textContent = match.hasNext ? 'OPENING MATCH' : 'CATALOGUED ENDPOINT';
    $('status-title').textContent = match.name ? match.name.name : 'Opening taking shape.';
    $('status-message').textContent = match.name
      ? `${match.name.eco} · ${match.hasNext ? 'This position matches a catalogued opening.' : 'No further positions are catalogued from here.'}`
      : 'This position matches catalogued lines. Keep playing to identify an opening.';
  }
  if (state === 'illegal') $('status-message').textContent = `That move isn’t legal. ${$('status-message').textContent}`;
  if (game.isCheckmate()) $('status-message').textContent += ' Checkmate.';
  else if (game.isDraw()) $('status-message').textContent += ' The game is drawn.';
  else if (game.isCheck()) $('status-message').textContent += ' Check.';
  if (mode === 'play' && engineMode && state !== 'gameover' && state !== 'engine-error') {
    $('status-kicker').textContent = state === 'opponent' ? 'COMPUTER’S TURN' : 'ENGINE PLAY';
    $('status-title').textContent = state === 'opponent' ? 'Computer is thinking.' : 'Continue playing.';
    $('status-message').textContent = `${match?.name ? `Last identified: ${match.name.name}. ` : ''}${state === 'illegal' ? 'That move isn’t legal. ' : ''}Playing the basic engine.`;
    if (game.isCheck()) $('status-message').textContent += ' Check.';
  } else if (mode === 'play' && state === 'engine-error') {
    $('status-kicker').textContent = 'ENGINE UNAVAILABLE';
    $('status-title').textContent = 'Unable to continue.';
    $('status-message').textContent = 'Retry the computer move, undo, or restart.';
  } else if (mode === 'play' && state === 'opponent') {
    $('status-kicker').textContent = 'COMPUTER’S TURN';
    $('status-message').textContent += ' The computer is choosing a catalogued move.';
  } else if (mode === 'play' && state === 'catalog-end') {
    $('status-kicker').textContent = 'PLAY STOPPED';
    $('status-title').textContent = match?.matched ? 'End of catalogued line.' : 'Outside the catalog.';
    $('status-message').textContent = `${match?.name ? `Last identified: ${match.name.name}. ` : ''}No catalogued continuation is available. Continue with the engine, undo, or restart.`;
  } else if (mode === 'play' && state === 'gameover') {
    $('status-kicker').textContent = 'GAME OVER';
    $('status-title').textContent = playResult.title;
    $('status-message').textContent = `${playResult.description} Undo your last move or restart.`;
  }
}

function render() {
  const hints = !hinted ? [] : mode !== 'challenge' ? (catalog ? catalogMoves(catalog, game) : []) : challengeMoves();
  renderBoard(hints);
  renderPlayers();
  const history = game.history();
  $('hint-button').textContent = mode !== 'challenge' ? (hinted ? '✦  Hide hints' : '✦  Show hints') : '✦  Show a hint';
  if (mode !== 'challenge') {
    $('hint-button').setAttribute('aria-pressed', String(hinted));
    $('hint-button').disabled = !catalog || (mode === 'play' && (engineMode || (state !== 'turn' && state !== 'illegal')));
  } else {
    $('hint-button').removeAttribute('aria-pressed');
  }
  $('flip-button').setAttribute('aria-pressed', String(flipped));
  $('hint-message').hidden = mode === 'challenge' || !hinted;
  $('hint-message').textContent = hints.length
    ? `Catalogued moves: ${hints.map((move) => move.san).join(', ')}.`
    : 'No catalogued next moves from this position.';
  $('undo-button').hidden = mode === 'challenge';
  $('challenge-controls').hidden = mode !== 'challenge';
  $('playback-button').disabled = state === 'opponent' || state === 'loading' || pendingPromotion !== null;
  $('challenge-progress').hidden = mode !== 'challenge';
  $('best-score').hidden = mode !== 'challenge';
  $('catalog-options').hidden = mode !== 'play' || state !== 'catalog-end';
  $('engine-settings').hidden = mode !== 'play' || !engineMode;
  $('engine-retry').hidden = mode !== 'play' || state !== 'engine-error';
  $('result-options').hidden = mode !== 'play' || state !== 'gameover';
  if (mode === 'challenge') renderChallenge(history);
  else renderExplore(history);
  const container = $('move-history');
  container.replaceChildren();
  if (!history.length) {
    const empty = document.createElement('span');
    empty.className = 'history-empty';
    empty.textContent = 'Your moves will appear here.';
    container.append(empty);
  } else {
    for (let i = 0; i < history.length; i += 2) {
      const pair = document.createElement('span');
      pair.className = 'move-pair';
      pair.textContent = `${i / 2 + 1}. ${history[i]}${i + 1 < history.length ? `  ${history[i + 1]}` : ''}`;
      container.append(pair);
    }
  }
  $('move-summary').textContent = history.length ? `${Math.ceil(history.length / 2)} ${Math.ceil(history.length / 2) === 1 ? 'MOVE' : 'MOVES'}` : '—';
  saveSession();
}

$('challenge-mode').addEventListener('click', () => {
  switchMode('challenge');
  $('menu').querySelector('summary').focus({ preventScroll: true });
});
$('explore-mode').addEventListener('click', () => {
  switchMode('explore');
  $('menu').querySelector('summary').focus({ preventScroll: true });
});
$('play-mode').addEventListener('click', () => {
  switchMode('play');
  $('menu').querySelector('summary').focus({ preventScroll: true });
});
$('board-theme').addEventListener('change', updateAppearance);
$('piece-style').addEventListener('change', updateAppearance);
$('piece-colors').addEventListener('change', updateAppearance);
$('challenge-track').addEventListener('change', () => {
  challengeTrack = $('challenge-track').value;
  challengeLine = 'auto';
  start('challenge');
});
$('challenge-line').addEventListener('change', () => {
  challengeLine = $('challenge-line').value;
  start('challenge', true);
});
$('hint-button').addEventListener('click', () => {
  if (mode === 'challenge' && !hinted) hintedTurns++;
  hinted = mode === 'challenge' ? true : !hinted;
  if (mode === 'challenge') state = 'turn';
  render();
});
$('undo-button').addEventListener('click', () => {
  clearTimeout(timer);
  stopEngine();
  let undone;
  do {
    undone = game.undo();
    if (!undone) return;
    recognition.pop();
  } while (mode === 'play' && undone.color !== playerColor());
  selected = null;
  hinted = false;
  if (mode === 'play') syncPlayTurn();
  else {
    state = 'turn';
    render();
  }
});
$('flip-button').addEventListener('click', () => {
  flipped = !flipped;
  if (mode === 'play') {
    selected = null;
    hinted = false;
    syncPlayTurn();
  } else render();
});
$('restart-button').addEventListener('click', () => start(mode, true));
$('catalog-options').addEventListener('click', showCatalogDialog);
$('catalog-restart').addEventListener('click', () => start('play', true));
$('catalog-undo').addEventListener('click', () => $('undo-button').click());
$('catalog-dismiss').addEventListener('click', () => $('catalog-dialog').close());
$('catalog-continue').addEventListener('click', () => {
  engineMode = true;
  hinted = false;
  $('engine-depth').value = $('catalog-depth').value;
  syncPlayTurn();
});
$('engine-depth').addEventListener('change', () => {
  $('catalog-depth').value = $('engine-depth').value;
  if (mode === 'play' && engineMode && state === 'opponent') syncPlayTurn();
  else saveSession();
});
$('catalog-depth').addEventListener('change', () => {
  $('engine-depth').value = $('catalog-depth').value;
  saveSession();
});
$('engine-retry').addEventListener('click', syncPlayTurn);
$('result-options').addEventListener('click', showResultDialog);
$('result-restart').addEventListener('click', () => start('play', true));
$('result-dismiss').addEventListener('click', () => $('result-dialog').close());
$('completion-replay').addEventListener('click', () => start('challenge', true));
$('completion-dismiss').addEventListener('click', () => $('completion-dialog').close());
document.querySelectorAll('[data-promotion]').forEach((button) => {
  button.addEventListener('click', () => {
    const move = pendingPromotion;
    pendingPromotion = null;
    $('promotion-dialog').close();
    playMove(move.from, move.to, button.dataset.promotion);
  });
});
$('cancel-promotion').addEventListener('click', () => $('promotion-dialog').close());
$('promotion-dialog').addEventListener('close', () => {
  if (!$('promotion-dialog').open) {
    pendingPromotion = null;
    saveSession();
  }
});
for (const id of ['catalog-dialog', 'result-dialog', 'completion-dialog']) {
  $(id).addEventListener('close', () => saveSession());
}
document.addEventListener('click', (event) => {
  if (!$('menu').contains(event.target)) $('menu').open = false;
});

initPlayback({
  getMoves: () => game.history(),
  getVariations: () => mode === 'challenge' ? variationsFor(opening) : [],
  onOpen: pauseTurnClock,
  onClose: () => {
    resumeTurnClock();
    saveSession();
  },
  onPreview: () => {
    if (mode === 'challenge' && !completed && !hinted) {
      hintedTurns++;
      hinted = true;
      render();
    }
  }
});

$('install-button').addEventListener('click', async () => {
  if (!installPrompt) return;
  const prompt = installPrompt;
  installPrompt = null;
  $('install-button').hidden = true;
  try {
    await prompt.prompt();
  } catch (error) {
    console.error('Unable to show install prompt:', error);
    notice('The install prompt could not be opened. Try installing from your browser menu.');
  }
});
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  $('install-button').hidden = false;
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  $('install-button').hidden = true;
});

loadAppearance();
const lastMode = loadSessions();
sessionReady = true;
if (!restoreSession(lastMode)) start('play');
fetch('./data/opening-frequencies.json')
  .then((response) => {
    if (!response.ok) throw new Error(`Opening frequencies request failed: ${response.status}`);
    return response.json();
  })
  .then((data) => {
    if (!data || !data.counts || typeof data.counts !== 'object' || Array.isArray(data.counts)
      || Object.values(data.counts).some((counts) => !counts || typeof counts !== 'object' || Array.isArray(counts)
        || Object.values(counts).some((count) => !Number.isSafeInteger(count) || count < 0 || count === Number.MAX_SAFE_INTEGER))) {
      throw new Error('Invalid opening frequencies data.');
    }
    frequencies = data;
    if (mode === 'play') resumePlay();
  })
  .catch((error) => {
    console.error('Unable to load opening frequencies:', error);
    frequenciesFailed = true;
    notice('Opening frequencies could not be loaded. Catalog moves will have equal odds.');
    if (mode === 'play') resumePlay();
  });
fetch('./data/positions.json')
  .then((response) => {
    if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
    return response.json();
  })
  .then((data) => {
    catalog = data;
    if (mode === 'explore' || mode === 'play') {
      rebuildRecognition();
      if (mode === 'play') resumePlay();
      else render();
    }
  })
  .catch((error) => {
    console.error('Unable to load opening catalog:', error);
    catalogFailed = true;
    notice('The opening catalog could not be loaded. Reconnect and reload to enable identification.');
    if (mode === 'play') resumePlay();
    else if (mode === 'explore') render();
  });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.error('Unable to enable offline access:', error);
    notice('Offline access could not be enabled. Check your connection and reload.');
  });
}
