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
  }
];
