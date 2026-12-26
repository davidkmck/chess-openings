import { Chess } from '../src/vendor/chess.js';
import { openings } from '../src/openings.js';
import { scorePractice, readProgress, recordPractice } from '../src/scoring.js';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  assert(openings.length === 20, 'There should be 20 challenges');
  assert(new Set(openings.map((opening) => opening.id)).size === openings.length, 'Challenge IDs must be unique');
  for (const opening of openings) {
    const game = new Chess();
    for (const [index, [from, to, san, note]] of opening.moves.entries()) {
      const move = game.move({ from, to });
      assert(move.san === san, `${opening.name}: expected ${san}, got ${move.san}`);
      if (index % 2 === (opening.color === 'w' ? 0 : 1)) {
        assert(Boolean(note), `${opening.name}: user moves need a hint`);
      }
    }
  }
  assert(scorePractice([0, 0], 0, 0) === 1000, 'Immediate perfect moves earn 1000');
  assert(scorePractice([15000, 30000], 1, 1) === 675, 'Speed, retry and hint scoring');
  assert(scorePractice([60000], 20, 0) === 0, 'Scores cannot go below zero');
  assert(readProgress(4).finishes === 4 && readProgress(4).bestScore === null, 'Legacy finishes are retained');
  const first = recordPractice(4, 800, 0);
  assert(first.finishes === 5 && first.bestScore === 800 && first.mastered, 'Perfect completion unlocks mastery');
  const lower = recordPractice(first, 700, 1);
  assert(lower.finishes === 6 && lower.bestScore === 800 && lower.mastered, 'Lower scores preserve best and mastery');
  const improved = recordPractice(lower, 900, 2);
  assert(improved.bestScore === 900 && improved.mastered, 'A higher score updates the best');
  assert(!recordPractice(undefined, 900, 1).mastered, 'A retry does not unlock mastery');
  document.querySelector('#result').textContent = 'PASS';
} catch (error) {
  document.querySelector('#result').textContent = `FAIL: ${error.message}`;
  console.error(error);
}
