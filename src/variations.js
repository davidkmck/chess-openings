import { Chess } from './vendor/chess.js';

// The first line is the original challenge, except for the Muzio Gambit's
// added continuation.
const alternatives = {
  italian: ['Evans Gambit', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Bc5'],
  'queens-gambit': ['Exchange Variation', 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6'],
  sicilian: ['Closed Sicilian', 'e4 c5 Nf3 Nc6 Nc3 e5 Bc4 Be7 d3 d6'],
  'caro-kann': ['Tartakower Variation', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Nxf6+ exf6'],
  'ruy-lopez': ['Exchange Variation', 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 d4 exd4'],
  scotch: ['Göring Gambit', 'e4 e5 Nf3 Nc6 d4 exd4 c3 dxc3 Bc4 Nf6'],
  'kings-gambit': ['Salvio Gambit', 'e4 e5 f4 exf4 Nf3 g5 Bc4 g4 Ne5 Qh4+ Kf1 Nh6'],
  london: ['Bishop Development', 'd4 d5 Nf3 Nf6 Bf4 e6 e3 c5 Bd3 Nc6'],
  english: ['Four Knights Variation', 'c4 e5 Nc3 Nf6 Nf3 Nc6 d4 exd4 Nxd4 Bb4'],
  catalan: ['Queen Development', 'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Qc2 O-O'],
  reti: ['d3 Setup', 'Nf3 d5 c4 e6 g3 Nf6 Bg2 Be7 d3 O-O'],
  vienna: ['Vienna Gambit', 'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Qf3 f5'],
  french: ['Winawer Variation', 'e4 e6 d4 d5 Nc3 Bb4 Ne2 dxe4 a3 Bxc3+'],
  scandinavian: ['Bronstein Variation', 'e4 d5 exd5 Qxd5 Nc3 Qd6 d4 Nf6 Nf3 a6'],
  pirc: ['...c6 Setup', 'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 c6'],
  alekhine: ['Flohr Variation', 'e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4 Be2 c6'],
  dutch: ['Nimzo-Dutch Variation', 'd4 f5 c4 Nf6 g3 e6 Bg2 Bb4+ Bd2 Be7'],
  'kings-indian': ['Early ...c5', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 c5 d5 d6'],
  'nimzo-indian': ['Hübner Setup', 'd4 Nf6 c4 e6 Nc3 Bb4 e3 c5 Bd3 Nc6'],
  grunfeld: ['Neo-Grünfeld', 'd4 Nf6 c4 g6 Nc3 Bg7 Nf3 O-O g3 d5']
};

const additionalVariations = {
  italian: [
    ['giuoco-pianissimo', 'Giuoco Pianissimo', 'e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 Nc3 d6']
  ],
  'queens-gambit': [
    ['three-knights', 'Three Knights Variation', 'd4 d5 c4 e6 Nf3 Nf6 Nc3 Be7 Bf4 O-O'],
    ['queens-gambit-accepted', "Queen's Gambit Accepted", 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5']
  ],
  sicilian: [
    ['taimanov', 'Taimanov Variation', 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7'],
    ['alapin', 'Alapin Variation', 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 cxd4 Nc6']
  ],
  'caro-kann': [
    ['bronstein-larsen', 'Bronstein-Larsen Variation', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Nxf6+ gxf6'],
    ['advance', 'Advance Variation', 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5']
  ],
  'ruy-lopez': [
    ['worrall-attack', 'Worrall Attack', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 Qe2 b5 Bb3 Be7']
  ],
  french: [
    ['rubinstein', 'Rubinstein Variation', 'e4 e6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Nf3 Ngf6'],
    ['advance', 'Advance Variation', 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6']
  ]
};

function movesFromSan(san, name) {
  const game = new Chess();
  return san.split(' ').map((notation) => {
    const move = game.move(notation);
    return [move.from, move.to, move.san, `A move in the ${name}.`];
  });
}

const cache = new Map();

export function variationsFor(opening) {
  if (!cache.has(opening.id)) {
    const [name, san] = alternatives[opening.id];
    const mainMoves = opening.id === 'kings-gambit'
      ? [...opening.moves, ['d1', 'f3', 'Qxf3', 'Recapture with the queen and attack f7.'], ['d8', 'f6', 'Qf6']]
      : opening.moves;
    cache.set(opening.id, [
      {
        id: 'main',
        name: opening.id === 'kings-gambit' ? 'Muzio Gambit' : 'Main line',
        moves: mainMoves.map((move) => move[3] ? move : [...move.slice(0, 3), `A move in the ${opening.name}.`])
      },
      { id: 'alternative', name, moves: movesFromSan(san, name) },
      ...(additionalVariations[opening.id] || []).map(([id, name, san]) => ({
        id, name, moves: movesFromSan(san, name)
      }))
    ]);
  }
  return cache.get(opening.id);
}
