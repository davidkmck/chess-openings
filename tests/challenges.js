import { Chess } from '../src/vendor/chess.js';
import { openings } from '../src/openings.js';
import { variationsFor } from '../src/variations.js';
import { scorePractice, readProgress, recordPractice } from '../src/scoring.js';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  assert(openings.length === 20, 'There should be 20 challenges');
  assert(new Set(openings.map((opening) => opening.id)).size === openings.length, 'Challenge IDs must be unique');
  for (const opening of openings) {
    const variations = variationsFor(opening);
    assert(variations.length >= 2, `${opening.name}: multiple variations are required`);
    assert(new Set(variations.map((variation) => variation.id)).size === variations.length, `${opening.name}: variation IDs must be unique`);
    for (const variation of variations) {
      const game = new Chess();
      for (const [index, [from, to, san, note]] of variation.moves.entries()) {
        const move = game.move({ from, to });
        assert(move.san === san, `${opening.name}: expected ${san}, got ${move.san}`);
        if (index % 2 === (opening.color === 'w' ? 0 : 1)) {
          assert(Boolean(note), `${opening.name}: user moves need a hint`);
        }
      }
    }
    for (let i = 0; i < variations.length; i++) {
      for (let j = i + 1; j < variations.length; j++) {
        const a = variations[i].moves;
        const b = variations[j].moves;
        const difference = a.findIndex((move, index) => b[index] && (move[0] !== b[index][0] || move[1] !== b[index][1]));
        assert(difference >= 0, `${opening.name}: variations must not be identical or prefixes`);
        assert(difference % 2 === (opening.color === 'w' ? 0 : 1), `${opening.name}: variation must be selectable by the player`);
      }
    }
  }
  assert(scorePractice([0, 0], 0, 0) === 1000, 'Immediate perfect moves earn 1000');
  assert(scorePractice([0], 0, 1) === 988, 'One hinted turn costs 12.5 points before rounding');
  assert(scorePractice([0, 0], 0, 2) === 975, 'Hint penalties add up before rounding');
  assert(scorePractice([15000, 30000], 1, 1) === 713, 'Speed, retry and hint scoring');
  assert(scorePractice([60000], 20, 0) === 0, 'Scores cannot go below zero');
  const ids = ['main', 'alternative'];
  assert(readProgress(4, ids).finishes === 4 && readProgress(4, ids).bestScore === null, 'Legacy finishes are retained');
  const legacy = readProgress({ finishes: 3, bestScore: 900, mastered: true }, ids);
  assert(legacy.masteredVariations.join() === 'main' && !legacy.mastered, 'Previous mastery credits only the original line');
  assert(readProgress({ mastered: true }, ids, false).masteredVariations.length === 0, 'Changed lines cannot inherit old mastery');
  const first = recordPractice(4, 800, 0, 'main', ids);
  assert(first.finishes === 5 && first.bestScore === 800 && !readProgress(first, ids).mastered, 'One perfect variation is not opening mastery');
  const lower = recordPractice(first, 700, 1, 'alternative', ids);
  assert(lower.finishes === 6 && lower.bestScore === 800 && !readProgress(lower, ids).mastered, 'A retry cannot master the variation');
  const improved = recordPractice(lower, 900, 0, 'alternative', ids);
  assert(improved.bestScore === 900 && readProgress(improved, ids).mastered, 'All perfect variations unlock mastery');
  assert(readProgress(recordPractice(improved, 600, 1, 'main', ids), ids).mastered, 'Mastery persists after a retry');
  document.querySelector('#result').textContent = 'PASS';
} catch (error) {
  document.querySelector('#result').textContent = `FAIL: ${error.message}`;
  console.error(error);
}
