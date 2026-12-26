// Moves are fixed, legal main lines: [from, to, SAN, coaching note for that move].
export const openings = [
  {
    id: 'italian', name: 'Italian Game', family: 'THE CLASSICS', color: 'w',
    description: 'A timeless opening with a quick eye on the center.',
    detail: 'Open game · Beginner friendly', tag: 'WHITE',
    moves: [
      ['e2', 'e4', 'e4', 'Claim the center and open a path for your bishop.'],
      ['e7', 'e5', 'e5'], ['g1', 'f3', 'Nf3', 'Develop your knight and put pressure on e5.'],
      ['b8', 'c6', 'Nc6'], ['f1', 'c4', 'Bc4', 'Point your bishop toward the sensitive f7 square.'],
      ['f8', 'c5', 'Bc5'], ['c2', 'c3', 'c3', 'Support a future push to d4.'],
      ['g8', 'f6', 'Nf6'], ['d2', 'd3', 'd3', 'Give your center a solid foundation.'],
      ['d7', 'd6', 'd6']
    ]
  },
  {
    id: 'queens-gambit', name: "Queen's Gambit", family: 'THE CLASSICS', color: 'w',
    description: 'Offer a pawn to build a commanding center.',
    detail: 'Closed game · Strategic', tag: 'WHITE',
    moves: [
      ['d2', 'd4', 'd4', 'Start by taking space in the center.'],
      ['d7', 'd5', 'd5'], ['c2', 'c4', 'c4', 'Challenge Black’s central pawn.'],
      ['e7', 'e6', 'e6'], ['b1', 'c3', 'Nc3', 'Develop a knight and add pressure to d5.'],
      ['g8', 'f6', 'Nf6'], ['c1', 'g5', 'Bg5', 'Develop your bishop and pin the knight.'],
      ['f8', 'e7', 'Be7'], ['e2', 'e3', 'e3', 'Support the center and free your other bishop.'],
      ['b8', 'd7', 'Nbd7']
    ]
  },
  {
    id: 'sicilian', name: 'Sicilian Defense', family: 'FIGHTING BACK', color: 'b',
    description: 'Meet 1. e4 with an ambitious, unbalanced reply.',
    detail: 'Semi-open · Dynamic', tag: 'BLACK',
    moves: [
      ['e2', 'e4', 'e4'], ['c7', 'c5', 'c5', 'Challenge the center from the side.'],
      ['g1', 'f3', 'Nf3'], ['d7', 'd6', 'd6', 'Control e5 and prepare to develop.'],
      ['d2', 'd4', 'd4'], ['c5', 'd4', 'cxd4', 'Exchange your c-pawn for a central pawn.'],
      ['f3', 'd4', 'Nxd4'], ['g8', 'f6', 'Nf6', 'Develop with an attack on e4.'],
      ['b1', 'c3', 'Nc3'], ['a7', 'a6', 'a6', 'Keep White’s pieces out of b5.']
    ]
  },
  {
    id: 'caro-kann', name: 'Caro-Kann Defense', family: 'SOLID FOUNDATIONS', color: 'b',
    description: 'A resilient structure with room to develop.',
    detail: 'Semi-open · Solid', tag: 'BLACK',
    moves: [
      ['e2', 'e4', 'e4'], ['c7', 'c6', 'c6', 'Prepare to challenge the center with d5.'],
      ['d2', 'd4', 'd4'], ['d7', 'd5', 'd5', 'Strike at White’s central pawn.'],
      ['b1', 'c3', 'Nc3'], ['d5', 'e4', 'dxe4', 'Exchange in the center.'],
      ['c3', 'e4', 'Nxe4'], ['c8', 'f5', 'Bf5', 'Develop your light-squared bishop actively.'],
      ['e4', 'g3', 'Ng3'], ['f5', 'g6', 'Bg6', 'Keep the bishop on a useful diagonal.']
    ]
  },
  {
    id: 'ruy-lopez', name: 'Ruy Lopez', family: 'THE CLASSICS', color: 'w',
    description: 'Put early pressure on the knight defending e5.',
    detail: 'Open game · Strategic', tag: 'WHITE',
    moves: [
      ['e2', 'e4', 'e4', 'Claim the center.'], ['e7', 'e5', 'e5'],
      ['g1', 'f3', 'Nf3', 'Develop and attack e5.'], ['b8', 'c6', 'Nc6'],
      ['f1', 'b5', 'Bb5', 'Pressure the knight defending e5.'], ['a7', 'a6', 'a6'],
      ['b5', 'a4', 'Ba4', 'Keep the bishop on the diagonal.'], ['g8', 'f6', 'Nf6'],
      ['e1', 'g1', 'O-O', 'Castle to safety.'], ['f8', 'e7', 'Be7']
    ]
  },
  {
    id: 'scotch', name: 'Scotch Game', family: 'THE CLASSICS', color: 'w',
    description: 'Open the center early and develop actively.',
    detail: 'Open game · Active', tag: 'WHITE',
    moves: [
      ['e2', 'e4', 'e4', 'Take space in the center.'], ['e7', 'e5', 'e5'],
      ['g1', 'f3', 'Nf3', 'Attack the e5 pawn.'], ['b8', 'c6', 'Nc6'],
      ['d2', 'd4', 'd4', 'Challenge the center immediately.'], ['e5', 'd4', 'exd4'],
      ['f3', 'd4', 'Nxd4', 'Recapture with your knight.'], ['g8', 'f6', 'Nf6'],
      ['b1', 'c3', 'Nc3', 'Develop and defend e4.'], ['f8', 'b4', 'Bb4']
    ]
  },
  {
    id: 'kings-gambit', name: "King's Gambit", family: 'THE CLASSICS', color: 'w',
    description: 'Offer a pawn for open lines and initiative.',
    detail: 'Open game · Aggressive', tag: 'WHITE',
    moves: [
      ['e2', 'e4', 'e4', 'Occupy the center.'], ['e7', 'e5', 'e5'],
      ['f2', 'f4', 'f4', 'Offer the f-pawn to challenge e5.'], ['e5', 'f4', 'exf4'],
      ['g1', 'f3', 'Nf3', 'Develop and prepare to castle.'], ['g7', 'g5', 'g5'],
      ['f1', 'c4', 'Bc4', 'Aim your bishop at f7.'], ['g5', 'g4', 'g4'],
      ['e1', 'g1', 'O-O', 'Castle, offering the knight for activity.'], ['g4', 'f3', 'gxf3']
    ]
  },
  {
    id: 'london', name: 'London System', family: 'SOLID FOUNDATIONS', color: 'w',
    description: 'Develop a reliable setup around a strong bishop.',
    detail: 'Closed game · Solid', tag: 'WHITE',
    moves: [
      ['d2', 'd4', 'd4', 'Claim central space.'], ['d7', 'd5', 'd5'],
      ['g1', 'f3', 'Nf3', 'Develop toward the center.'], ['g8', 'f6', 'Nf6'],
      ['c1', 'f4', 'Bf4', 'Develop the bishop outside the pawn chain.'], ['e7', 'e6', 'e6'],
      ['e2', 'e3', 'e3', 'Support d4 and open your other bishop.'], ['c7', 'c5', 'c5'],
      ['c2', 'c3', 'c3', 'Reinforce your center.'], ['b8', 'c6', 'Nc6']
    ]
  },
  {
    id: 'english', name: 'English Opening', family: 'FLANK OPENINGS', color: 'w',
    description: 'Fight for central squares from the flank.',
    detail: 'Flank opening · Flexible', tag: 'WHITE',
    moves: [
      ['c2', 'c4', 'c4', 'Control d5 from the flank.'], ['e7', 'e5', 'e5'],
      ['b1', 'c3', 'Nc3', 'Develop and support d5.'], ['g8', 'f6', 'Nf6'],
      ['g2', 'g3', 'g3', 'Prepare to fianchetto your bishop.'], ['d7', 'd5', 'd5'],
      ['c4', 'd5', 'cxd5', 'Exchange the central pawn.'], ['f6', 'd5', 'Nxd5'],
      ['f1', 'g2', 'Bg2', 'Develop the bishop on the long diagonal.'], ['d5', 'b6', 'Nb6']
    ]
  },
  {
    id: 'catalan', name: 'Catalan Opening', family: 'FLANK OPENINGS', color: 'w',
    description: 'Combine a central pawn presence with a fianchetto.',
    detail: 'Closed game · Positional', tag: 'WHITE',
    moves: [
      ['d2', 'd4', 'd4', 'Claim space in the center.'], ['g8', 'f6', 'Nf6'],
      ['c2', 'c4', 'c4', 'Challenge d5.'], ['e7', 'e6', 'e6'],
      ['g2', 'g3', 'g3', 'Prepare the Catalan bishop.'], ['d7', 'd5', 'd5'],
      ['f1', 'g2', 'Bg2', 'Pressure the center along the diagonal.'], ['f8', 'e7', 'Be7'],
      ['g1', 'f3', 'Nf3', 'Develop and prepare to castle.'], ['e8', 'g8', 'O-O']
    ]
  },
  {
    id: 'reti', name: 'Réti Opening', family: 'FLANK OPENINGS', color: 'w',
    description: 'Keep your central pawn options flexible.',
    detail: 'Flank opening · Flexible', tag: 'WHITE',
    moves: [
      ['g1', 'f3', 'Nf3', 'Develop while keeping your options open.'], ['d7', 'd5', 'd5'],
      ['c2', 'c4', 'c4', 'Challenge the center from the side.'], ['e7', 'e6', 'e6'],
      ['g2', 'g3', 'g3', 'Prepare a kingside fianchetto.'], ['g8', 'f6', 'Nf6'],
      ['f1', 'g2', 'Bg2', 'Develop on the long diagonal.'], ['f8', 'e7', 'Be7'],
      ['e1', 'g1', 'O-O', 'Castle your king to safety.'], ['e8', 'g8', 'O-O']
    ]
  },
  {
    id: 'vienna', name: 'Vienna Game', family: 'THE CLASSICS', color: 'w',
    description: 'Develop the queenside knight before committing the f-pawn.',
    detail: 'Open game · Flexible', tag: 'WHITE',
    moves: [
      ['e2', 'e4', 'e4', 'Occupy the center.'], ['e7', 'e5', 'e5'],
      ['b1', 'c3', 'Nc3', 'Develop while keeping f4 available.'], ['g8', 'f6', 'Nf6'],
      ['f1', 'c4', 'Bc4', 'Develop toward f7.'], ['f6', 'e4', 'Nxe4'],
      ['d1', 'h5', 'Qh5', 'Create a threat against f7.'], ['e4', 'd6', 'Nd6'],
      ['c4', 'b3', 'Bb3', 'Preserve the bishop.'], ['b8', 'c6', 'Nc6']
    ]
  },
  {
    id: 'french', name: 'French Defense', family: 'SOLID FOUNDATIONS', color: 'b',
    description: 'Build a resilient center against 1. e4.',
    detail: 'Semi-open · Solid', tag: 'BLACK',
    moves: [
      ['e2', 'e4', 'e4'], ['e7', 'e6', 'e6', 'Prepare to challenge e4 with d5.'],
      ['d2', 'd4', 'd4'], ['d7', 'd5', 'd5', 'Strike at the center.'],
      ['b1', 'c3', 'Nc3'], ['g8', 'f6', 'Nf6', 'Develop and attack e4.'],
      ['e4', 'e5', 'e5'], ['f6', 'd7', 'Nfd7', 'Retreat and prepare a pawn break.'],
      ['f2', 'f4', 'f4'], ['c7', 'c5', 'c5', 'Challenge White’s pawn chain.']
    ]
  },
  {
    id: 'scandinavian', name: 'Scandinavian Defense', family: 'FIGHTING BACK', color: 'b',
    description: 'Challenge White’s center on the first move.',
    detail: 'Semi-open · Direct', tag: 'BLACK',
    moves: [
      ['e2', 'e4', 'e4'], ['d7', 'd5', 'd5', 'Challenge e4 immediately.'],
      ['e4', 'd5', 'exd5'], ['d8', 'd5', 'Qxd5', 'Recapture the pawn with your queen.'],
      ['b1', 'c3', 'Nc3'], ['d5', 'a5', 'Qa5', 'Move the queen out of danger.'],
      ['d2', 'd4', 'd4'], ['g8', 'f6', 'Nf6', 'Develop toward the center.'],
      ['g1', 'f3', 'Nf3'], ['c7', 'c6', 'c6', 'Give the queen a retreat and support d5.']
    ]
  },
  {
    id: 'pirc', name: 'Pirc Defense', family: 'FIGHTING BACK', color: 'b',
    description: 'Invite a broad center, then challenge it.',
    detail: 'Flexible · Dynamic', tag: 'BLACK',
    moves: [
      ['e2', 'e4', 'e4'], ['d7', 'd6', 'd6', 'Prepare to develop flexibly.'],
      ['d2', 'd4', 'd4'], ['g8', 'f6', 'Nf6', 'Attack e4.'],
      ['b1', 'c3', 'Nc3'], ['g7', 'g6', 'g6', 'Prepare to fianchetto your bishop.'],
      ['g1', 'f3', 'Nf3'], ['f8', 'g7', 'Bg7', 'Place the bishop on the long diagonal.'],
      ['f1', 'e2', 'Be2'], ['e8', 'g8', 'O-O', 'Castle your king.']
    ]
  },
  {
    id: 'alekhine', name: 'Alekhine Defense', family: 'FIGHTING BACK', color: 'b',
    description: 'Provoke White’s pawns to advance.',
    detail: 'Semi-open · Dynamic', tag: 'BLACK',
    moves: [
      ['e2', 'e4', 'e4'], ['g8', 'f6', 'Nf6', 'Attack the e4 pawn.'],
      ['e4', 'e5', 'e5'], ['f6', 'd5', 'Nd5', 'Retreat to an active central square.'],
      ['d2', 'd4', 'd4'], ['d7', 'd6', 'd6', 'Challenge White’s advanced pawn.'],
      ['g1', 'f3', 'Nf3'], ['g7', 'g6', 'g6', 'Prepare to develop your bishop.'],
      ['c2', 'c4', 'c4'], ['d5', 'b6', 'Nb6', 'Keep the knight active.']
    ]
  },
  {
    id: 'dutch', name: 'Dutch Defense', family: 'FIGHTING BACK', color: 'b',
    description: 'Contest e4 and seek kingside play.',
    detail: 'Closed game · Dynamic', tag: 'BLACK',
    moves: [
      ['d2', 'd4', 'd4'], ['f7', 'f5', 'f5', 'Control e4 from the flank.'],
      ['c2', 'c4', 'c4'], ['g8', 'f6', 'Nf6', 'Develop and add control of e4.'],
      ['g2', 'g3', 'g3'], ['e7', 'e6', 'e6', 'Support your center and free the bishop.'],
      ['f1', 'g2', 'Bg2'], ['f8', 'e7', 'Be7', 'Develop and prepare to castle.'],
      ['g1', 'f3', 'Nf3'], ['e8', 'g8', 'O-O', 'Castle your king.']
    ]
  },
  {
    id: 'kings-indian', name: "King's Indian Defense", family: 'FIGHTING BACK', color: 'b',
    description: 'Let White build a center before challenging it.',
    detail: 'Closed game · Dynamic', tag: 'BLACK',
    moves: [
      ['d2', 'd4', 'd4'], ['g8', 'f6', 'Nf6', 'Develop and control e4.'],
      ['c2', 'c4', 'c4'], ['g7', 'g6', 'g6', 'Prepare to fianchetto your bishop.'],
      ['b1', 'c3', 'Nc3'], ['f8', 'g7', 'Bg7', 'Develop along the long diagonal.'],
      ['e2', 'e4', 'e4'], ['d7', 'd6', 'd6', 'Prepare to challenge the center.'],
      ['g1', 'f3', 'Nf3'], ['e8', 'g8', 'O-O', 'Castle before choosing a pawn break.']
    ]
  },
  {
    id: 'nimzo-indian', name: 'Nimzo-Indian Defense', family: 'SOLID FOUNDATIONS', color: 'b',
    description: 'Pin the knight and contest central squares.',
    detail: 'Closed game · Strategic', tag: 'BLACK',
    moves: [
      ['d2', 'd4', 'd4'], ['g8', 'f6', 'Nf6', 'Develop and control e4.'],
      ['c2', 'c4', 'c4'], ['e7', 'e6', 'e6', 'Open a path for your bishop.'],
      ['b1', 'c3', 'Nc3'], ['f8', 'b4', 'Bb4', 'Pin the knight to the king.'],
      ['e2', 'e3', 'e3'], ['e8', 'g8', 'O-O', 'Castle to safety.'],
      ['f1', 'd3', 'Bd3'], ['d7', 'd5', 'd5', 'Challenge the center.']
    ]
  },
  {
    id: 'grunfeld', name: 'Grünfeld Defense', family: 'FIGHTING BACK', color: 'b',
    description: 'Counterattack White’s pawn center.',
    detail: 'Closed game · Dynamic', tag: 'BLACK',
    moves: [
      ['d2', 'd4', 'd4'], ['g8', 'f6', 'Nf6', 'Develop toward the center.'],
      ['c2', 'c4', 'c4'], ['g7', 'g6', 'g6', 'Prepare the fianchetto.'],
      ['b1', 'c3', 'Nc3'], ['d7', 'd5', 'd5', 'Strike at the center.'],
      ['c4', 'd5', 'cxd5'], ['f6', 'd5', 'Nxd5', 'Recapture with the knight.'],
      ['e2', 'e4', 'e4'], ['d5', 'c3', 'Nxc3', 'Exchange the knight on c3.']
    ]
  }
];
