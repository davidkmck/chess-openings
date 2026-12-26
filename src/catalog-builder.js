import { Chess } from './vendor/chess.js';

export function positionKey(game) {
  return game.fen().split(' ').slice(0, 4).join(' ');
}

export function buildCatalog(volumes) {
  const root = { children: new Map(), names: [] };
  for (const volume of volumes) {
    for (const line of volume.trim().split(/\r?\n/).slice(1)) {
      const [eco, name, pgn] = line.split('\t');
      if (!eco || !name || !pgn) throw new Error('Invalid opening catalog row.');
      const moves = pgn.replace(/\d+\.(?:\.\.)?/g, '').trim().split(/\s+/);
      let node = root;
      for (const move of moves) {
        if (!node.children.has(move)) node.children.set(move, { children: new Map(), names: [] });
        node = node.children.get(move);
      }
      node.names.push({ eco, name });
    }
  }

  const index = {};
  const game = new Chess();
  function visit(node, depth) {
    const key = positionKey(game);
    const entry = index[key] || { names: [], next: [] };
    for (const name of node.names) {
      if (!entry.names.some((existing) => existing.name === name.name)) {
        entry.names.push({ ...name, depth });
      }
    }
    index[key] = entry;
    for (const [san, child] of node.children) {
      let move;
      try {
        move = game.move(san);
      } catch (error) {
        throw new Error(`Invalid catalog move ${san} after ${game.history().join(' ')}: ${error.message}`);
      }
      const uci = move.from + move.to + (move.promotion || '');
      if (!entry.next.includes(uci)) entry.next.push(uci);
      visit(child, depth + 1);
      game.undo();
    }
  }
  visit(root, 0);
  for (const entry of Object.values(index)) {
    entry.names.sort((a, b) => b.depth - a.depth);
    entry.names = entry.names.map(({ eco, name }) => ({ eco, name }));
  }
  return index;
}

export function identifyPosition(index, game, previousName = null) {
  const entry = index[positionKey(game)];
  if (!entry) return { matched: false, name: previousName, hasNext: false };
  return { matched: true, name: entry.names[0] || previousName, hasNext: entry.next.length > 0 };
}

export function catalogMoves(index, game) {
  const entry = index[positionKey(game)];
  if (!entry) return [];
  const next = new Set(entry.next);
  return game.moves({ verbose: true }).filter((move) =>
    next.has(move.from + move.to + (move.promotion || ''))
  );
}
