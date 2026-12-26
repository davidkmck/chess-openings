import { Chess } from './vendor/chess.js';
import { identifyPosition } from './catalog-builder.js';
import { openings } from './openings.js';

const $ = (id) => document.getElementById(id);
const files = 'abcdefgh';
const pieces = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
};
const pieceNames = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const storageKey = 'first-move-progress-v1';
let progress = {};
let opening = openings[0];
let mode = 'challenge';
let game = new Chess();
let selected = null;
let hinted = false;
let mistakes = 0;
let completed = false;
let state = 'turn';
let timer;
let installPrompt;
let catalog = null;
let catalogFailed = false;
let recognition = [];
let pendingPromotion = null;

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

function renderMenu() {
  $('challenge-mode').setAttribute('aria-pressed', String(mode === 'challenge'));
  $('explore-mode').setAttribute('aria-pressed', String(mode === 'explore'));
  const list = $('opening-list');
  list.replaceChildren();
  for (const item of openings) {
    const count = Number.isSafeInteger(progress[item.id]) && progress[item.id] > 0 ? progress[item.id] : 0;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'opening-card';
    button.setAttribute('aria-pressed', String(mode === 'challenge' && item.id === opening.id));
    const label = document.createElement('span');
    label.textContent = item.name;
    const detail = document.createElement('small');
    detail.textContent = `${item.tag} · ${count} ${count === 1 ? 'FINISH' : 'FINISHES'}`;
    button.append(label, detail);
    button.addEventListener('click', () => {
      opening = item;
      start('challenge');
      $('menu').querySelector('summary').focus({ preventScroll: true });
    });
    list.append(button);
  }
}

function start(nextMode) {
  clearTimeout(timer);
  if ($('promotion-dialog').open) $('promotion-dialog').close();
  pendingPromotion = null;
  mode = nextMode;
  game = new Chess();
  selected = null;
  hinted = false;
  mistakes = 0;
  completed = false;
  recognition = [];
  state = mode === 'challenge' && opening.color === 'b' ? 'opponent' : 'turn';
  $('menu').open = false;
  renderMenu();
  render();
  if (state === 'opponent') scheduleOpponent();
}

function scheduleOpponent() {
  timer = setTimeout(() => {
    const move = opening.moves[game.history().length];
    try {
      game.move({ from: move[0], to: move[1] });
    } catch (error) {
      console.error('Invalid challenge move:', error);
      state = 'error';
      notice('This challenge contains an invalid move and cannot continue.');
      render();
      return;
    }
    if (game.history().length === opening.moves.length) finish();
    else {
      state = 'turn';
      render();
    }
  }, 450);
}

function finish() {
  if (!completed) {
    completed = true;
    const previous = progress[opening.id];
    progress[opening.id] = (Number.isSafeInteger(previous) && previous > 0 ? previous : 0) + 1;
    saveProgress();
    renderMenu();
  }
  state = 'complete';
  render();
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
  game.move({ from, to, ...(promotion ? { promotion } : {}) });
  selected = null;
  hinted = false;
  if (mode === 'explore') {
    updateRecognition();
    state = 'turn';
    render();
  } else if (game.history().length === opening.moves.length) {
    finish();
  } else {
    state = 'opponent';
    render();
    scheduleOpponent();
  }
}

function selectSquare(square) {
  if (state === 'opponent' || state === 'complete' || state === 'error' || pendingPromotion) return;
  const piece = game.get(square);
  if (selected === square) {
    selected = null;
  } else if (piece && piece.color === game.turn()) {
    selected = square;
  } else if (selected) {
    if (mode === 'challenge') {
      const move = opening.moves[game.history().length];
      if (selected === move[0] && square === move[1]) {
        playMove(selected, square);
        return;
      }
      mistakes++;
      selected = null;
      state = 'incorrect';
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
      return;
    }
    playMove(selected, square);
    return;
  }
  state = 'turn';
  render();
}

function renderBoard() {
  const board = $('board');
  const focusedSquare = board.contains(document.activeElement) ? document.activeElement.dataset.square : null;
  board.replaceChildren();
  const flipped = mode === 'challenge' && opening.color === 'b';
  const ranks = flipped ? '12345678' : '87654321';
  const columns = flipped ? [...files].reverse().join('') : files;
  const history = game.history({ verbose: true });
  const last = history[history.length - 1];
  const legal = mode === 'explore' && selected ? game.moves({ square: selected, verbose: true }).map((move) => move.to) : [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = columns[col] + ranks[row];
      const piece = game.get(square);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.square = square;
      const light = (files.indexOf(square[0]) + Number(square[1])) % 2 === 1;
      button.className = `square ${light ? 'light' : 'dark'}${selected === square ? ' selected' : ''}${last && (last.from === square || last.to === square) ? ' last-move' : ''}${hinted && opening.moves[history.length]?.[0] === square ? ' hint-square' : ''}${legal.includes(square) ? ' legal-target' : ''}${piece ? ' occupied' : ''}`;
      button.setAttribute('aria-label', `${square}${piece ? `, ${piece.color === 'w' ? 'white' : 'black'} ${pieceNames[piece.type]}` : ', empty'}`);
      button.setAttribute('aria-pressed', String(selected === square));
      if (piece) {
        const glyph = document.createElement('span');
        glyph.className = `piece ${piece.color === 'w' ? 'white-piece' : 'black-piece'}`;
        glyph.textContent = pieces[piece.color][piece.type];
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
  if (focusedSquare) board.querySelector(`[data-square="${focusedSquare}"]`).focus({ preventScroll: true });
}

function renderChallenge(history) {
  const ownMoves = opening.moves.filter((_, i) => i % 2 === (opening.color === 'w' ? 0 : 1)).length;
  const done = history.filter((_, i) => i % 2 === (opening.color === 'w' ? 0 : 1)).length;
  $('training-category').textContent = 'OPENING CHALLENGE';
  $('opening-name').textContent = opening.name;
  $('side-pill').textContent = `PLAYING ${opening.color === 'w' ? 'WHITE' : 'BLACK'}`;
  $('board-top-player').textContent = opening.color === 'w' ? 'BLACK / COMPUTER' : 'WHITE / COMPUTER';
  $('board-bottom-player').textContent = opening.color === 'w' ? 'WHITE / YOU' : 'BLACK / YOU';
  $('board-progress').textContent = `${done} / ${ownMoves} MOVES`;
  $('coach-label').textContent = 'YOUR PRACTICE';
  $('move-count').textContent = `${done} / ${ownMoves}`;
  $('progress-fill').style.width = `${done / ownMoves * 100}%`;
  $('progress-label').textContent = `${done} / ${ownMoves}`;
  $('hint-button').disabled = state === 'opponent' || state === 'complete' || state === 'error';
  $('status-kicker').textContent = state === 'complete' ? 'LINE COMPLETE' : state === 'opponent' ? 'THEIR TURN' : state === 'error' ? 'CHALLENGE ERROR' : 'YOUR TURN';
  $('status-title').textContent = state === 'complete' ? 'Nicely played.' : state === 'opponent' ? 'Their move.' : state === 'incorrect' ? 'Not quite. Try again.' : state === 'error' ? 'Unable to continue.' : 'Find your move.';
  $('status-message').textContent = state === 'complete'
    ? `You finished the line${mistakes ? ` with ${mistakes} ${mistakes === 1 ? 'retry' : 'retries'}` : ' without a retry'}.`
    : state === 'opponent' ? 'Watch how the other side responds.'
    : state === 'incorrect' ? 'That’s not the move in this line. Try again or ask for a hint.'
    : state === 'error' ? 'Choose another challenge or restart.'
    : hinted ? `${opening.moves[history.length][3]} Try ${opening.moves[history.length][2]}.`
    : 'Select a piece, then choose its destination.';
}

function renderExplore(history) {
  const match = recognition[recognition.length - 1];
  $('training-category').textContent = 'EXPLORE OPENINGS';
  $('opening-name').textContent = 'Play both sides';
  $('side-pill').textContent = 'FREE PLAY';
  $('board-top-player').textContent = 'BLACK';
  $('board-bottom-player').textContent = 'WHITE';
  $('board-progress').textContent = `${history.length} ${history.length === 1 ? 'PLY' : 'PLIES'}`;
  $('coach-label').textContent = 'OPENING IDENTIFIER';
  $('move-count').textContent = '';
  $('undo-button').disabled = history.length === 0;
  if (!catalog) {
    $('status-kicker').textContent = catalogFailed ? 'CATALOG UNAVAILABLE' : 'LOADING CATALOG';
    $('status-title').textContent = catalogFailed ? 'Identification unavailable.' : 'Getting ready.';
    $('status-message').textContent = catalogFailed ? 'Legal moves still work. Reconnect and reload to try again.' : 'Loading the offline opening catalog.';
  } else if (!history.length) {
    $('status-kicker').textContent = 'YOUR BOARD';
    $('status-title').textContent = 'Make the first move.';
    $('status-message').textContent = 'Play both sides. We’ll identify openings as they appear.';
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
}

function render() {
  renderBoard();
  const history = game.history();
  $('hint-button').hidden = mode !== 'challenge';
  $('undo-button').hidden = mode !== 'explore';
  $('challenge-progress').hidden = mode !== 'challenge';
  $('turn-label').textContent = `${game.turn() === 'w' ? 'WHITE' : 'BLACK'} TO MOVE`;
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
}

$('challenge-mode').addEventListener('click', () => {
  start('challenge');
  $('menu').querySelector('summary').focus({ preventScroll: true });
});
$('explore-mode').addEventListener('click', () => {
  start('explore');
  $('menu').querySelector('summary').focus({ preventScroll: true });
});
$('hint-button').addEventListener('click', () => {
  hinted = true;
  state = 'turn';
  render();
});
$('undo-button').addEventListener('click', () => {
  if (!game.undo()) return;
  recognition.pop();
  selected = null;
  state = 'turn';
  render();
});
$('restart-button').addEventListener('click', () => start(mode));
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
  pendingPromotion = null;
});
document.addEventListener('click', (event) => {
  if (!$('menu').contains(event.target)) $('menu').open = false;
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

start('challenge');
fetch('./data/positions.json')
  .then((response) => {
    if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
    return response.json();
  })
  .then((data) => {
    catalog = data;
    if (mode === 'explore') {
      rebuildRecognition();
      render();
    }
  })
  .catch((error) => {
    console.error('Unable to load opening catalog:', error);
    catalogFailed = true;
    notice('The opening catalog could not be loaded. Reconnect and reload to enable identification.');
    if (mode === 'explore') render();
  });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.error('Unable to enable offline access:', error);
    notice('Offline access could not be enabled. Check your connection and reload.');
  });
}
