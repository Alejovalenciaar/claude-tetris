'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS_DARK = [
  null,
  '#00f0ff', // I - cyan neón
  '#f5ff3a', // O - amarillo ácido
  '#b026ff', // T - violeta
  '#39ff14', // S - verde neón
  '#ff2b6d', // Z - rosa/rojo
  '#8fb4ff', // J - azul pálido
  '#ff8a00', // L - naranja
  '#c0c8d8', // Tuerca - acero
  '#ffffff', // Comodín
  '#ff5a1f', // Bomba
  '#ffe600', // Rayo
  '#ff2bd6', // Tinte
  '#7dff9b', // Gravedad
  '#5ad1ff', // Congelar
];

const COLORS_LIGHT = [
  null,
  '#0b8fa3', // I
  '#e0a800', // O
  '#8e3fd1', // T
  '#2f9e44', // S
  '#e03131', // Z
  '#3b6fd4', // J
  '#e8590c', // L
  '#5c6675', // Tuerca
  '#343a40', // Comodín
  '#f76707', // Bomba
  '#6741d9', // Rayo
  '#c2255c', // Tinte
  '#2b8a3e', // Gravedad
  '#1864ab', // Congelar
];

let COLORS = COLORS_DARK;
let lightTheme = false;
let gridColor = 'rgba(0, 240, 255, 0.08)';

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  [[8,8,8],[8,0,8],[8,8,8]],                  // Tuerca (hueco central)
];

const LINE_SCORES = [0, 100, 300, 500, 800];

// ---- Power-ups ----
// Los tipos continúan tras los de PIECES para que también indexen COLORS.
const WILD = 9; // comodín: solo existe en el tablero (lo crea Tinte)
const BOMB = 10, BOLT = 11, TINT = 12, GRAVITY = 13, FREEZE = 14;
const POWERS = {
  [BOMB]:    { name: 'Bomba',    icon: '💣' },
  [BOLT]:    { name: 'Rayo',     icon: '⚡' },
  [TINT]:    { name: 'Tinte',    icon: '🎨' },
  [GRAVITY]: { name: 'Gravedad', icon: '⬇️' },
  [FREEZE]:  { name: 'Congelar', icon: '❄️' },
};
const POWER_EVERY = 5;     // líneas entre power-ups
const FREEZE_MS = 5000;
const FLASH_MS = 350;
const POWER_BLOCK_SCORE = 10; // por bloque destruido, × nivel

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const powerEl = document.getElementById('power-status');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let pendingPowers, freezeLeft, flashCells, flashLeft;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomPiece() {
  const type = Math.floor(Math.random() * (PIECES.length - 1)) + 1;
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function randomPower() {
  const types = Object.keys(POWERS).map(Number);
  const type = types[Math.floor(Math.random() * types.length)];
  return { type, shape: [[type]], x: Math.floor(COLS / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

// Vacía la celda si está dentro del tablero; devuelve 1 si había un bloque
function destroyCell(r, c) {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return 0;
  flashCells.push([r, c]);
  const had = board[r][c] ? 1 : 0;
  board[r][c] = 0;
  return had;
}

// Color bajo la pieza; si no hay (suelo o comodín), el más abundante
function tintTarget(x, y) {
  const below = y + 1 < ROWS ? board[y + 1][x] : 0;
  if (below && below !== WILD) return below;
  const counts = {};
  for (const v of board.flat())
    if (v && v !== WILD) counts[v] = (counts[v] || 0) + 1;
  const colors = Object.keys(counts).map(Number);
  return colors.length ? colors.reduce((a, b) => (counts[b] > counts[a] ? b : a)) : 0;
}

function applyPower({ type, x, y }) {
  flashCells = [];
  flashLeft = FLASH_MS;
  let destroyed = 0;
  switch (type) {
    case BOMB:
      for (let r = y - 1; r <= y + 1; r++)
        for (let c = x - 1; c <= x + 1; c++)
          destroyed += destroyCell(r, c);
      break;
    case BOLT:
      for (let c = 0; c < COLS; c++) destroyed += destroyCell(y, c);
      for (let r = 0; r < ROWS; r++) destroyed += destroyCell(r, x);
      // la fila desaparece y baja lo que tenía encima
      board.splice(y, 1);
      board.unshift(new Array(COLS).fill(0));
      break;
    case TINT: {
      const target = tintTarget(x, y);
      if (!target) break;
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++)
          if (board[r][c] === target) {
            board[r][c] = WILD;
            flashCells.push([r, c]);
          }
      break;
    }
    case GRAVITY:
      for (let c = 0; c < COLS; c++) {
        const blocks = board.map(row => row[c]).filter(Boolean);
        const gaps = ROWS - blocks.length;
        for (let r = 0; r < ROWS; r++) {
          const v = r < gaps ? 0 : blocks[r - gaps];
          if (v && v !== board[r][c]) flashCells.push([r, c]);
          board[r][c] = v;
        }
      }
      break;
    case FREEZE:
      freezeLeft = FREEZE_MS;
      break;
  }
  score += destroyed * POWER_BLOCK_SCORE * level;
}

// Cada comodín cubre un hueco de su fila
function isRowComplete(row) {
  const gaps = row.filter(v => v === 0).length;
  const wilds = row.filter(v => v === WILD).length;
  return gaps <= wilds;
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (isRowComplete(board[r])) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    pendingPowers += Math.floor((lines + cleared) / POWER_EVERY) - Math.floor(lines / POWER_EVERY);
    lines += cleared;
    // Gravedad y Tinte pueden completar más de 4 líneas a la vez
    score += (LINE_SCORES[cleared] || LINE_SCORES[4] + (cleared - 4) * 300) * level;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    updateHUD();
  }
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  if (POWERS[current.type]) applyPower(current);
  else merge();
  clearLines();
  spawn();
  updateHUD();
}

function spawn() {
  current = next;
  if (pendingPowers > 0) {
    pendingPowers--;
    next = randomPower();
  } else {
    next = randomPiece();
  }
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
  updatePowerStatus();
}

function updatePowerStatus() {
  const power = POWERS[current.type] || POWERS[next.type];
  let text;
  if (freezeLeft > 0) text = `❄️ ${(freezeLeft / 1000).toFixed(1)} s`;
  else if (power) text = `${power.icon} ${power.name}`;
  else {
    const left = POWER_EVERY - (lines % POWER_EVERY);
    text = left === 1 ? 'en 1 línea' : `en ${left} líneas`;
  }
  if (powerEl.textContent !== text) powerEl.textContent = text;
}

function drawIcon(context, x, y, icon, size) {
  context.globalAlpha = 1;
  context.shadowBlur = 0;
  context.fillStyle = '#ffffff';
  context.font = `${Math.round(size * 0.55)}px sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(icon, (x + 0.5) * size, (y + 0.5) * size + 1);
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const color = COLORS[colorIndex];
  const px = x * size + 2, py = y * size + 2, s = size - 4;
  const a = alpha ?? 1;
  const icon = colorIndex === WILD ? '★' : POWERS[colorIndex]?.icon;
  context.save();
  if (lightTheme && a >= 1) {
    // estilo plano: relleno sólido sin glow
    context.fillStyle = color;
    context.fillRect(px, py, s, s);
    if (icon) drawIcon(context, x, y, icon, size);
    context.restore();
    return;
  }
  if (a < 1) {
    // ghost: solo contorno punteado
    context.globalAlpha = 0.5;
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.setLineDash([3, 3]);
    context.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
    context.restore();
    return;
  }
  // relleno oscuro translúcido + borde neón con glow
  context.fillStyle = color;
  context.globalAlpha = 0.22;
  context.fillRect(px, py, s, s);
  context.globalAlpha = 1;
  context.shadowColor = color;
  context.shadowBlur = 10;
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.strokeRect(px + 1, py + 1, s - 2, s - 2);
  if (icon) {
    drawIcon(context, x, y, icon, size);
    context.restore();
    return;
  }
  // núcleo brillante
  context.shadowBlur = 0;
  context.fillStyle = color;
  context.globalAlpha = 0.85;
  const inset = Math.round(size * 0.3);
  context.fillRect(x * size + inset, y * size + inset, size - inset * 2, size - inset * 2);
  context.restore();
}

function drawGrid() {
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);

  // destello de las celdas afectadas por un power-up
  if (flashLeft > 0) {
    ctx.save();
    ctx.globalAlpha = 0.6 * (flashLeft / FLASH_MS);
    ctx.fillStyle = lightTheme ? '#ffd43b' : '#ffffff';
    for (const [r, c] of flashCells) ctx.fillRect(c * BLOCK, r * BLOCK, BLOCK, BLOCK);
    ctx.restore();
  }
}

function drawNext() {
  const NB = 30;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    overlay.classList.remove('hidden');
  }
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  if (flashLeft > 0) flashLeft -= dt;
  if (freezeLeft > 0) {
    // congelado: no hay caída automática, pero el jugador sigue moviendo
    freezeLeft = Math.max(0, freezeLeft - dt);
    updatePowerStatus();
  } else {
    dropAccum += dt;
  }
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece();
    }
  }
  draw();
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  gameOver = false;
  dropInterval = 1000;
  dropAccum = 0;
  pendingPowers = 0;
  freezeLeft = 0;
  flashCells = [];
  flashLeft = 0;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP') { togglePause(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);

// ---- Tema claro / oscuro ----
const themeBtn = document.getElementById('theme-toggle');
const lightQuery = window.matchMedia('(prefers-color-scheme: light)');

function storedTheme() {
  try { return localStorage.getItem('theme'); } catch (e) { return null; }
}

function applyTheme(theme) {
  lightTheme = theme === 'light';
  document.documentElement.dataset.theme = theme;
  COLORS = lightTheme ? COLORS_LIGHT : COLORS_DARK;
  gridColor = lightTheme ? 'rgba(0, 0, 0, 0.1)' : 'rgba(0, 240, 255, 0.08)';
  themeBtn.textContent = lightTheme ? 'Modo oscuro' : 'Modo claro';
  themeBtn.setAttribute('aria-pressed', String(lightTheme));
  // repintar aunque el juego esté en pausa o terminado
  if (current && next) { draw(); drawNext(); }
}

themeBtn.addEventListener('click', () => {
  const theme = lightTheme ? 'dark' : 'light';
  try { localStorage.setItem('theme', theme); } catch (e) {}
  applyTheme(theme);
  themeBtn.blur(); // evita que Space active el botón durante la partida
});

// Seguir el cambio del sistema solo si el usuario no eligió manualmente
lightQuery.addEventListener('change', e => {
  if (!storedTheme()) applyTheme(e.matches ? 'light' : 'dark');
});

applyTheme(storedTheme() || (lightQuery.matches ? 'light' : 'dark'));

init();
