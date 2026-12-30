# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Vanilla JS Tetris on HTML5 Canvas. No dependencies, no `package.json`, no build, no tests, no linter. UI text and README are in Spanish; keep new user-facing strings in Spanish.

## Run

```bash
python3 -m http.server 8000   # then open http://localhost:8000
# or: open index.html
```

## Architecture

Three files: `index.html` (DOM: `#board` canvas, side panel, `#overlay`), `style.css`, `game.js` (all logic).

`game.js` key points:
- State is module-level `let` globals (`board`, `current`, `next`, `score`, `lines`, `level`, `paused`, `gameOver`, `dropAccum`, `dropInterval`, `animId`), all reset in `init()`. Restart button calls `init()`.
- Board = `ROWS × COLS` matrix; cell is `0` or piece type 1–8 (8 = tuerca, 3×3 ring with empty center). Type doubles as index into `COLORS` and `PIECES` (index 0 is `null`). Piece shapes store their type number in filled cells, so `merge()` copies values directly.
- Power-ups: types 10–14 (`POWERS`), 1×1 pieces never merged; `lockPiece()` calls `applyPower()` instead of `merge()`. One queued into `next` every `POWER_EVERY` lines (`pendingPowers`). Type 9 (`WILD`) = wildcard board cell made by Tinte; `isRowComplete()`: row clears if gaps ≤ wildcards. `COLORS_*` cover 1–18, `PIECES` only 1–8.
- Non-standard pieces: `PENTOMINOES` types 15–17 (+, U, Y; `PENTOMINO_CHANCE` in `randomPiece()`), `SINGLE` = 18 (1×1, queued via `pendingSingles` when ≥4 lines clear at once; takes priority over pending power-ups). These merge normally.
- Scoring: `scoreClear()` = `(base × B2B × combo + perfect) × level`; `combo` doubles as multiplier, reset in `lockPiece()` on non-power turns without a clear. T-spin = `isTSpin()` (3-corner rule), depends on `rotatedLast`: always move pieces via `moveBy()`/`tryRotate()` so the flag stays right.
- Audio: WebAudio oscillators, `playNotes()`; context created on first keydown (`unlockAudio()`). Mute (`M`) stored in `localStorage.muted`.
- Piece: `{ type, shape, x, y }`. Rotation = `rotateCW` (matrix transpose+reverse) + `tryRotate` kicks `[0,-1,1,-2,2]` horizontally only (not SRS).
- `collide(shape, ox, oy)` is the single collision check used by movement, rotation, ghost, spawn.
- Loop: `requestAnimationFrame(loop)` accumulates `dt` into `dropAccum`; gravity step when ≥ `dropInterval`. Lock path: `lockPiece()` → `merge()` → `clearLines()` (updates score/level/speed) → `spawn()` (collision on spawn → `endGame()`).
- Speed: `max(100, 1000 − (level−1)×90)` ms; level = `floor(lines/10)+1`.
- Pause/game over stop the loop via `cancelAnimationFrame(animId)`; overlay shown by removing `.hidden`.

## Gotchas

- Changing `COLS`/`ROWS`/`BLOCK` requires updating `<canvas id="board">` width/height in `index.html` (`COLS×BLOCK` × `ROWS×BLOCK`). Next-piece canvas is 120×120 (4 cells × 30px, hardcoded `NB` in `drawNext`).
- Known issues in current code: resuming from pause doesn't re-hide the overlay.
