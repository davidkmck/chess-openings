# First Move

A small, phone-first, offline chess opening trainer. Open the menu to choose a mode:

- **Opening challenges:** practice two curated variations for each of 20 openings as White or Black. Choose between the supported moves as you play. Finishes and personal best scores are saved on this device. A star marks an opening once you complete every supported variation without a mistake; hints do not prevent mastery.
- **Explore openings** (the default): move both sides freely. The app enforces legal moves, identifies catalogued positions (including transpositions), and tells you when a position is no longer in the catalog. Show hints to see arrows and notation for catalogued next moves, or undo to return to a previous position. An uncatalogued move is not necessarily a bad move.
- **Play openings:** play one side while the computer chooses among catalogued continuations. Flip the board to switch sides immediately; the player always controls the pieces at the bottom. Legal moves outside the catalog are allowed. When no catalogued continuation exists, restart, undo, or continue against the offline chess engine. The engine's search depth can be set to 1 or 2 plies (individual moves). Undo keeps the engine active until restart; undo takes back through your last move.

Use the flip button to view the board from either side in all modes. During catalog play, the computer picks a catalogued move without evaluating its strength. The optional engine uses a shallow material and positioning evaluation; it is a basic opponent, not a full-strength chess engine. Hints show catalogued moves and are unavailable once engine play starts.

### Challenge scoring

Complete a variation to earn 700 points plus up to 300 speed points. Each move earns full speed credit immediately, falling linearly to zero at 30 seconds; the score uses the average across your moves. Each illegal attempt costs 50 points, and using a hint costs 50 points once per turn. A legal move outside the practiced variations is not played or penalized as a retry: it may be perfectly good, but is not part of this exercise. Scores are rounded and cannot go below zero. Only your turns are timed; the clock pauses while the app is backgrounded or the computer moves.

Existing finish counts and best scores are preserved. A previous mistake-free completion counts toward the original variation, except for the King's Gambit, whose original line was extended to include the follow-up to the knight sacrifice. The opening star now requires completing both supported variations without mistakes.

## Run locally

Serve this directory over HTTP (opening `index.html` directly does not enable the service worker). For example:

On Windows, run:

```powershell
.\serve.ps1
```

Visit `http://127.0.0.1:8000`. Press Ctrl+C to stop the server. Use `.\serve.ps1 -Port 8001` to choose another port.

Alternatively, if Python is installed:

```sh
python -m http.server 8000
```

Then visit `http://localhost:8000`. No build step or application dependencies are required.

Once the app has loaded online and its service worker has installed, it can be used offline on the same device and browser. Install it through the browser's install button or menu; on iOS, use Share → Add to Home Screen. Installation and service workers require HTTPS or localhost. Progress is stored in browser local storage and is not synced between devices.

Challenges follow curated variations rather than playing a full game. They do not cover every sound continuation; Explore mode can be used to investigate other catalogued moves. The identifier uses the most recently matched opening name until a more specific named position appears; it can only recognize positions in the bundled catalog. To deploy an update, increment the cache name in `sw.js`. An existing service worker updates once its old app tabs have been closed.

## Data and licenses

The offline position catalog is generated from the [Lichess chess-openings dataset](https://github.com/lichess-org/chess-openings), revision `48a8c0e733facfdc9a3723fe882e51ec28014074`, released under CC0. The source TSV files are included in `data`. The generator is `src/catalog-builder.js`.

Legal moves are provided by [chess.js 1.4.0](https://github.com/jhlywa/chess.js), distributed under the BSD 2-Clause license in `src/vendor/CHESS-JS-LICENSE`.

To run the checks, start the local server and visit `http://127.0.0.1:8000/tests/catalog.html`, `http://127.0.0.1:8000/tests/challenges.html`, `http://127.0.0.1:8000/tests/engine.html`, and `http://127.0.0.1:8000/tests/play.html`.
