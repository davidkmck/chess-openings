# First Move

A small, phone-first, offline chess opening trainer. Open the menu to choose a mode:

- **Opening challenges:** practice 20 fixed lines as White or Black. Finishes and personal best scores are saved on this device. A star marks an opening once you complete it without a mistake; hints do not prevent mastery.
- **Explore openings** (the default): move both sides freely. The app enforces legal moves, identifies catalogued positions (including transpositions), and tells you when a position is no longer in the catalog. Show hints to see arrows and notation for catalogued next moves, or undo to return to a previous position. An uncatalogued move is not necessarily a bad move.

Use the flip button to view the board from either side in both modes.

### Challenge scoring

Complete the line to earn 700 points plus up to 300 speed points. Each move earns full speed credit immediately, falling linearly to zero at 30 seconds; the score uses the average across your moves. Each incorrect attempt costs 50 points, and using a hint costs 50 points once per turn. Scores are rounded and cannot go below zero. Only your turns are timed; the clock pauses while the app is backgrounded or the computer moves.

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

Challenges follow the selected fixed line rather than playing a full game. The identifier uses the most recently matched opening name until a more specific named position appears; it can only recognize positions in the bundled catalog. To deploy an update, increment the cache name in `sw.js`. An existing service worker updates once its old app tabs have been closed.

## Data and licenses

The offline position catalog is generated from the [Lichess chess-openings dataset](https://github.com/lichess-org/chess-openings), revision `48a8c0e733facfdc9a3723fe882e51ec28014074`, released under CC0. The source TSV files are included in `data`. The generator is `src/catalog-builder.js`.

Legal moves are provided by [chess.js 1.4.0](https://github.com/jhlywa/chess.js), distributed under the BSD 2-Clause license in `src/vendor/CHESS-JS-LICENSE`.

To run the checks, start the local server and visit `http://127.0.0.1:8000/tests/catalog.html` and `http://127.0.0.1:8000/tests/challenges.html`.
