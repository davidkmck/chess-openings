import { Chess } from './vendor/chess.js';

const files = 'abcdefgh';
const glyphs = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
};
const names = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
let disposePrevious;

export function initPlayback({ getMoves, getVariations, onOpen, onClose, onPreview }) {
  if (disposePrevious) disposePrevious();
  const $ = (id) => document.getElementById(id);
  const button = $('playback-button');
  const dialog = $('playback-dialog');
  const board = $('playback-board');
  const source = $('playback-source');
  const notation = $('playback-notation');
  const position = $('playback-position');
  const play = $('playback-play');
  const start = $('playback-start');
  const previous = $('playback-previous');
  const next = $('playback-next');
  const end = $('playback-end');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let game = new Chess();
  let snapshots = [];
  let moves = [];
  let variations = [];
  let index = 0;
  let timer = null;
  let opened = false;
  let error = '';

  function pause() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    play.textContent = 'Play';
  }

  function render() {
    const flipped = $('flip-button').getAttribute('aria-pressed') === 'true';
    const ranks = flipped ? '12345678' : '87654321';
    const columns = flipped ? [...files].reverse().join('') : files;
    const last = index ? moves[index - 1] : null;
    const fragment = document.createDocumentFragment();
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const square = columns[col] + ranks[row];
        const piece = game.get(square);
        const cell = document.createElement('div');
        cell.dataset.square = square;
        const light = (files.indexOf(square[0]) + Number(square[1])) % 2 === 1;
        cell.className = `square ${light ? 'light' : 'dark'}${last && (last.from === square || last.to === square) ? ' last-move' : ''}`;
        cell.setAttribute('role', 'img');
        cell.setAttribute('aria-label', `${square}, ${piece ? `${piece.color === 'w' ? 'white' : 'black'} ${names[piece.type]}` : 'empty'}`);
        if (piece) {
          const color = piece.color === 'w' ? 'white-piece' : 'black-piece';
          const style = $('piece-style').value;
          let glyph;
          if (style === 'classic') {
            glyph = document.createElement('span');
            glyph.className = `piece ${color}`;
            glyph.textContent = glyphs[piece.color][piece.type];
          } else {
            const namespace = 'http://www.w3.org/2000/svg';
            glyph = document.createElementNS(namespace, 'svg');
            glyph.setAttribute('class', `piece-vector ${color}`);
            glyph.setAttribute('viewBox', '0 0 48 48');
            const shape = document.createElementNS(namespace, 'use');
            shape.setAttribute('href', `./icons/pieces.svg#${style === 'modern' ? '' : `${style}-`}${piece.type}`);
            glyph.append(shape);
          }
          glyph.setAttribute('aria-hidden', 'true');
          cell.append(glyph);
        }
        if (col === 0 || row === 7) {
          if (col === 0) {
            const rank = document.createElement('span');
            rank.className = 'coordinate rank';
            rank.textContent = ranks[row];
            rank.setAttribute('aria-hidden', 'true');
            cell.append(rank);
          }
          if (row === 7) {
            const file = document.createElement('span');
            file.className = 'coordinate file';
            file.textContent = columns[col];
            file.setAttribute('aria-hidden', 'true');
            cell.append(file);
          }
        }
        fragment.append(cell);
      }
    }
    board.replaceChildren(fragment);
    position.textContent = error || (moves.length ? `Move ${index} of ${moves.length}` : 'No moves to replay.');
    start.disabled = previous.disabled = index === 0;
    end.disabled = next.disabled = play.disabled = index === moves.length;
    for (const item of notation.children) {
      if (Number(item.dataset.ply) === index) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    }
  }

  function goTo(ply) {
    index = ply;
    game.load(snapshots[index]);
    render();
  }

  function loadLine(sans, atEnd) {
    pause();
    game = new Chess();
    snapshots = [game.fen()];
    moves = [];
    error = '';
    try {
      for (const san of sans) {
        const move = game.move(san);
        if (!move) throw new Error('Invalid move');
        moves.push(move);
        snapshots.push(game.fen());
      }
    } catch (cause) {
      console.error('Unable to load playback moves:', cause);
      error = 'These moves could not be loaded for playback.';
      game = new Chess();
      snapshots = [game.fen()];
      moves = [];
    }
    notation.replaceChildren();
    moves.forEach((move, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.dataset.ply = String(i + 1);
      item.textContent = `${Math.floor(i / 2) + 1}${i % 2 ? '…' : '.'} ${move.san}`;
      item.setAttribute('aria-label', `Go to ${i % 2 ? 'black' : 'white'} move ${Math.floor(i / 2) + 1}, ${move.san}`);
      notation.append(item);
    });
    goTo(atEnd ? moves.length : 0);
  }

  function cleanup() {
    pause();
    if (opened) {
      opened = false;
      if (onClose) onClose();
      button.focus();
    }
  }

  function close() {
    if (dialog.open) dialog.close();
    cleanup();
  }

  button.addEventListener('click', () => {
    if (dialog.open) return;
    const hostBoard = $('board');
    board.dataset.theme = hostBoard.dataset.theme || 'sage';
    board.dataset.pieceColors = hostBoard.dataset.pieceColors || 'standard';
    variations = getVariations() || [];
    source.replaceChildren();
    const replay = document.createElement('option');
    replay.value = '';
    replay.textContent = 'Current game';
    source.append(replay);
    variations.forEach((variation, i) => {
      const option = document.createElement('option');
      option.value = String(i);
      option.textContent = variation.name;
      source.append(option);
    });
    $('playback-source-controls').hidden = variations.length === 0;
    loadLine(getMoves().slice(), true);
    dialog.showModal();
    opened = true;
    if (onOpen) onOpen();
    $('playback-close').focus();
  }, options);

  source.addEventListener('change', () => {
    if (source.value === '') {
      loadLine(getMoves().slice(), true);
    } else {
      const variation = variations[Number(source.value)];
      if (!variation) return;
      if (onPreview) onPreview(variation);
      loadLine(variation.moves.map((move) => move[2]), false);
    }
  }, options);
  start.addEventListener('click', () => { pause(); goTo(0); }, options);
  previous.addEventListener('click', () => { pause(); goTo(Math.max(0, index - 1)); }, options);
  next.addEventListener('click', () => { pause(); goTo(Math.min(moves.length, index + 1)); }, options);
  end.addEventListener('click', () => { pause(); goTo(moves.length); }, options);
  play.addEventListener('click', () => {
    if (timer !== null) { pause(); return; }
    if (index >= moves.length) return;
    play.textContent = 'Pause';
    timer = setInterval(() => {
      goTo(index + 1);
      if (index >= moves.length) pause();
    }, 1000);
  }, options);
  notation.addEventListener('click', (event) => {
    const item = event.target.closest('button[data-ply]');
    if (!item || !notation.contains(item)) return;
    pause();
    goTo(Number(item.dataset.ply));
  }, options);
  $('playback-close').addEventListener('click', close, options);
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); }, options);
  dialog.addEventListener('close', () => { if (!dialog.open) cleanup(); }, options);

  disposePrevious = () => {
    close();
    listeners.abort();
    disposePrevious = undefined;
  };
  return disposePrevious;
}
