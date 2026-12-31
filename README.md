# PrimeMover

A small, phone-first, offline chess opening trainer. Open the menu to choose a mode:

- **Opening challenges:** practice curated variations for each of 20 openings. Choose **Play** to use the opening's usual side or **Face** to train against it. Each track has its own progress, personal best, and star: complete every variation without mistakes for a half star, or without mistakes or hints for a full star. The recommended setting prioritizes unfinished lines when the computer chooses a response; you can also select a specific line. Changing the track or line restarts the challenge.
- **Explore openings:** move both sides freely. The app enforces legal moves, identifies catalogued positions (including transpositions), and tells you when a position is no longer in the catalog. Show hints to see arrows and notation for catalogued next moves, or undo to return to a previous position. An uncatalogued move is not necessarily a bad move.
- **Play openings** (the default): play one side while the computer chooses among catalogued continuations. During the first three moves, it favors moves observed more often in a sample of Lichess games; later or unseen move sequences use equal odds. Every catalogued move remains possible. Flip the board to switch sides immediately; the player always controls the pieces at the bottom. Legal moves outside the catalog are allowed. When no catalogued continuation exists, restart, undo, or continue against the offline chess engine. The engine's search depth can be set to 1 or 2 plies (individual moves). Undo keeps the engine active until restart; undo takes back through your last move. A completed game shows its result, with a special celebration when you win by checkmate.

Use the flip button to view the board from either side in all modes. A highlighted indicator shows whose turn it is beside the board. During catalog play, the computer picks a catalogued move without evaluating its strength. The optional engine uses a shallow material and positioning evaluation; it is a basic opponent, not a full-strength chess engine. In Explore and catalog play, toggle hints to show or hide catalogued moves; hints are unavailable once engine play starts.

Use **Playback** to replay the current game's moves without changing the game. Step through individual moves, select notation, or use automatic playback; the last move is highlighted. In a challenge, you can also preview a complete curated variation. Previewing during an active attempt counts as a hint for that turn; restart afterward for a fresh attempt.

Each mode remembers its current board and settings when you switch modes or reopen the app. Challenge timing pauses while you are away. Choosing a different opening starts a new challenge; Restart resets the current mode. Sessions are stored on this device and are not synced.

Open **Menu → Board appearance** to choose board colors, piece styles, and piece colors independently. Appearance is saved on this device and works offline. On desktop in landscape, the board scales to fit the window height.

### Challenge scoring

Complete a variation to earn 700 points plus up to 300 speed points. Each move earns full speed credit immediately, falling linearly to zero at 30 seconds; the score uses the average across your moves. Each illegal attempt costs 50 points, and using a hint costs 12.5 points once per turn (one quarter of a retry). A legal move outside the practiced variations is not played or penalized as a retry: it may be perfectly good, but is not part of this exercise. Scores are rounded and cannot go below zero. Only your turns are timed; the clock pauses while the app is backgrounded or the computer moves.

Existing finish counts, best scores, and completed-line credit are preserved in the Play track; Face progress starts separately. If an opening has gained required lines, its previous star may disappear until those lines are completed. Previous mistake-free completions whose hint use was not recorded count toward a half star. Older single-line mastery counts toward the original variation, except for the King's Gambit, whose original line was extended to include the follow-up to the knight sacrifice. Once earned, line credit is retained after later retries or hints.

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

An already-installed app may take time to show its new name, depending on the browser and operating system. Reinstalling can remove local progress.

Challenges follow curated variations rather than playing a full game. They do not cover every sound continuation; Explore mode can be used to investigate other catalogued moves. The identifier uses the most recently matched opening name until a more specific named position appears; it can only recognize positions in the bundled catalog. To deploy an update, increment the cache name in `sw.js`. An existing service worker updates once its old app tabs have been closed.

## Data and licenses

The offline position catalog is generated from the [Lichess chess-openings dataset](https://github.com/lichess-org/chess-openings), revision `48a8c0e733facfdc9a3723fe882e51ec28014074`, released under CC0. The source TSV files are included in `data`. The generator is `src/catalog-builder.js`.

The offline move frequencies are derived from the first 25,623 complete rated standard games in the first 8 MiB of the [November 2026 Lichess game export](https://database.lichess.org/standard/lichess_db_standard_rated_2026-11.pgn.zst), released under CC0. The sample covers approximately the first 19 minutes of the month, across its included time controls and ratings; it is not a comprehensive or current statistical survey. Frequencies are conditional on the exact move sequence, limited to six plies, and restricted to catalogued moves. One is added to each move's count so that moves absent from the sample remain possible. To regenerate, decompress the first 8 MiB of that export (SHA-256 `09d11099f1ae17e6bd62798cc7198f28454cc247153bd0b708bf237b634b1068`); a truncated-frame warning is expected. Run `.\tools\generate-opening-frequencies.ps1 -InputPath <sample.pgn> -OutputPath data\opening-frequencies.json`.

Legal moves are provided by [chess.js 1.4.0](https://github.com/jhlywa/chess.js), distributed under the BSD 2-Clause license in `src/vendor/CHESS-JS-LICENSE`.

To run the checks, start the local server and visit `http://127.0.0.1:8000/tests/appearance.html`, `http://127.0.0.1:8000/tests/catalog.html`, `http://127.0.0.1:8000/tests/challenges.html`, `http://127.0.0.1:8000/tests/engine.html`, `http://127.0.0.1:8000/tests/play.html`, `http://127.0.0.1:8000/tests/results.html`, and `http://127.0.0.1:8000/tests/sessions.html`.
