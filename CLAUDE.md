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
- Power-ups: types 10–14 (`POWERS`), 1×1 pieces never merged; `lockPiece()` calls `applyPower()` instead of `merge()`. One queued into `next` every `POWER_EVERY` lines (`pendingPowers`). Type 9 (`WILD`) = wildcard board cell made by Tinte; `isRowComplete()`: row clears if gaps ≤ wildcards. `COLORS_*` cover 1–14, `PIECES` only 1–8.
- Piece: `{ type, shape, x, y }`. Rotation = `rotateCW` (matrix transpose+reverse) + `tryRotate` kicks `[0,-1,1,-2,2]` horizontally only (not SRS).
- `collide(shape, ox, oy)` is the single collision check used by movement, rotation, ghost, spawn.
- Loop: `requestAnimationFrame(loop)` accumulates `dt` into `dropAccum`; gravity step when ≥ `dropInterval`. Lock path: `lockPiece()` → `merge()` → `clearLines()` (updates score/level/speed) → `spawn()` (collision on spawn → `endGame()`).
- Speed: `max(100, 1000 − (level−1)×90)` ms; level = `floor(lines/10)+1`.
- Pause/game over stop the loop via `cancelAnimationFrame(animId)`; overlay shown by removing `.hidden`.

## Gotchas

- Changing `COLS`/`ROWS`/`BLOCK` requires updating `<canvas id="board">` width/height in `index.html` (`COLS×BLOCK` × `ROWS×BLOCK`). Next-piece canvas is 120×120 (4 cells × 30px, hardcoded `NB` in `drawNext`).
- Known issues in current code: resuming from pause doesn't re-hide the overlay; `endGame()` called inside `loop` is undone because `loop` re-requests a frame after it, so the loop keeps running after game over.
