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
  '#ff8fd0', // Pentominó +
  '#00c2a0', // Pentominó U
  '#c98a4b', // Pentominó Y
  '#fff3c4', // Single 1×1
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
  '#f06595', // Pentominó +
  '#087f5b', // Pentominó U
  '#8a5a2b', // Pentominó Y
  '#a61e4d', // Single 1×1
];

const COLORS_RETRO_DARK = [
  null,
  '#22b8cf', // I
  '#fcc419', // O
  '#a566e8', // T
  '#40c057', // S
  '#fa5252', // Z
  '#4c7df0', // J
  '#fd7e14', // L
  '#adb5bd', // Tuerca
  '#f8f9fa', // Comodín
  '#f76707', // Bomba
  '#7950f2', // Rayo
  '#e64980', // Tinte
  '#2f9e44', // Gravedad
  '#1c7ed6', // Congelar
  '#faa2c1', // Pentominó +
  '#12b886', // Pentominó U
  '#b08050', // Pentominó Y
  '#ffec99', // Single 1×1
];

const COLORS_PASTEL = [
  null,
  '#8fd3e8', // I
  '#f7dc8a', // O
  '#c9a7eb', // T
  '#a8dcab', // S
  '#f5a3a3', // Z
  '#a3b8f0', // J
  '#f9c095', // L
  '#c3c8d4', // Tuerca
  '#7d739a', // Comodín
  '#f4a582', // Bomba
  '#9d8fd9', // Rayo
  '#f2a7c3', // Tinte
  '#9ad0b5', // Gravedad
  '#6f9fd8', // Congelar
  '#f7bfe0', // Pentominó +
  '#7fc9b8', // Pentominó U
  '#d2b48c', // Pentominó Y
  '#e4f0a0', // Single 1×1
];

const COLORS_PIXEL = [
  null,
  '#5fcde4', // I
  '#fbf236', // O
  '#9a52b8', // T
  '#6abe30', // S
  '#c93c3c', // Z
  '#5b6ee1', // J
  '#df7126', // L
  '#9badb7', // Tuerca
  '#cbdbfc', // Comodín
  '#d9a066', // Bomba
  '#4b4b9b', // Rayo
  '#b8478f', // Tinte
  '#37946e', // Gravedad
  '#3b76a0', // Congelar
  '#f7a8c8', // Pentominó +
  '#2aa88a', // Pentominó U
  '#a8693f', // Pentominó Y
  '#cfe88a', // Single 1×1
];

// ---- Skins ----
// `draw` pinta un bloque; `dark`/`light` son el aspecto según el modo de la página:
// paleta (tipos 1–18), rejilla, estrella del comodín, ghost (sin `ghost`, el color
// de la pieza), destello y mensajes. El fondo del tablero está en style.css.
const ON_DARK = { star: '#ffffff', flash: '#ffffff', popup: '#f5ff3a', popupEdge: '#07020f' };
const ON_LIGHT = { star: '#ffffff', flash: '#ffd43b', popup: '#c2255c', popupEdge: '#ffffff' };
const NEON_LOOK = { ...ON_DARK, colors: COLORS_DARK, grid: 'rgba(0, 240, 255, 0.08)' };

const SKINS = {
  retro: {
    draw: drawFlatBlock,
    dark: { ...ON_DARK, colors: COLORS_RETRO_DARK, grid: 'rgba(255, 255, 255, 0.12)', star: '#212529' },
    light: { ...ON_LIGHT, colors: COLORS_LIGHT, grid: 'rgba(0, 0, 0, 0.1)' },
  },
  neon: { draw: drawNeonBlock, dark: NEON_LOOK, light: NEON_LOOK }, // tablero siempre negro
  pastel: {
    draw: drawPastelBlock,
    dark: { ...ON_DARK, colors: COLORS_PASTEL, grid: 'rgba(255, 255, 255, 0.1)', popup: '#fbe7a1', popupEdge: '#2a2636' },
    light: { ...ON_LIGHT, colors: COLORS_PASTEL, grid: 'rgba(90, 60, 120, 0.15)', ghost: '#6b5b7b', flash: '#f783ac', popup: '#a04480' },
  },
  pixel: {
    draw: drawPixelBlock,
    dark: { ...ON_DARK, colors: COLORS_PIXEL, grid: 'rgba(203, 219, 252, 0.12)', star: '#222034', popup: '#fbf236', popupEdge: '#1d1b2e' },
    light: { ...ON_LIGHT, colors: COLORS_PIXEL, grid: 'rgba(0, 0, 0, 0.12)', star: '#222034', ghost: '#45403a', flash: '#ff922b', popup: '#8a3b12' },
  },
};

let skin = SKINS.neon;
let look = NEON_LOOK;
let COLORS = look.colors;
let lightTheme = false;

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

// ---- Piezas no estándar ----
// Fuera de PIECES para que no salgan con la misma probabilidad que las normales.
const PENTOMINOES = {
  15: [[0,15,0],[15,15,15],[0,15,0]],                   // +
  16: [[16,0,16],[16,16,16],[0,0,0]],                   // U
  17: [[0,17,0,0],[17,17,17,17],[0,0,0,0],[0,0,0,0]],   // Y
};
const SINGLE = 18; // 1×1, recompensa tras un Tetris (4+ líneas a la vez)
const PENTOMINO_CHANCE = 0.1;

// ---- Combos y bonus ----
const T_PIECE = 3;
const TSPIN_SCORES = [400, 800, 1200, 1600]; // por 0–3 líneas; sustituye a LINE_SCORES
const TSPIN_NAMES = ['T-SPIN', 'T-SPIN SIMPLE', 'T-SPIN DOBLE', 'T-SPIN TRIPLE'];
const B2B_FACTOR = 1.5;
const PERFECT_CLEAR_BONUS = 2000;
const POPUP_MS = 1200;

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const powerEl = document.getElementById('power-status');
const comboEl = document.getElementById('combo');
const soundLabelEl = document.getElementById('sound-label');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let pendingPowers, pendingSingles, freezeLeft, flashCells, flashLeft;
let combo;       // turnos consecutivos limpiando líneas; es también el multiplicador
let b2b;         // la última limpieza fue "difícil" (Tetris o T-spin)
let rotatedLast; // el último movimiento de la pieza fue una rotación (para T-spin)
let popup;       // { texts, left } mensaje flotante sobre el tablero

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function makePiece(type, template) {
  const shape = template.map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function randomKey(obj) {
  const keys = Object.keys(obj).map(Number);
  return keys[Math.floor(Math.random() * keys.length)];
}

function randomPiece() {
  if (Math.random() < PENTOMINO_CHANCE) {
    const type = randomKey(PENTOMINOES);
    return makePiece(type, PENTOMINOES[type]);
  }
  const type = Math.floor(Math.random() * (PIECES.length - 1)) + 1;
  return makePiece(type, PIECES[type]);
}

function randomPower() {
  const type = randomKey(POWERS);
  return makePiece(type, [[type]]);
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

function moveBy(dx, dy) {
  if (collide(current.shape, current.x + dx, current.y + dy)) return false;
  current.x += dx;
  current.y += dy;
  rotatedLast = false;
  return true;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      rotatedLast = true;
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

// Regla de las 3 esquinas: T recién girada con ≥3 esquinas de su caja 3×3 ocupadas
function isTSpin() {
  if (current.type !== T_PIECE || !rotatedLast) return false;
  const { x, y } = current;
  const corners = [[x, y], [x + 2, y], [x, y + 2], [x + 2, y + 2]];
  return corners.filter(([cx, cy]) => collide([[1]], cx, cy)).length >= 3;
}

// Suma los puntos de la jugada y lanza sus efectos
function scoreClear(cleared, tspin) {
  const tetris = cleared >= 4;
  const difficult = tetris || tspin;
  const isB2B = difficult && b2b;
  const perfect = board.every(row => row.every(v => v === 0));
  combo++;
  b2b = difficult;

  let base;
  if (tspin) base = TSPIN_SCORES[cleared];
  // Gravedad y Tinte pueden completar más de 4 líneas a la vez
  else base = LINE_SCORES[cleared] || LINE_SCORES[4] + (cleared - 4) * 300;
  if (isB2B) base *= B2B_FACTOR;
  const points = (base * combo + (perfect ? PERFECT_CLEAR_BONUS : 0)) * level;
  score += points;

  const texts = [];
  if (perfect) texts.push('PERFECT CLEAR');
  if (difficult) texts.push((tspin ? TSPIN_NAMES[cleared] : 'TETRIS') + (isB2B ? ' B2B' : ''));
  if (combo > 1) texts.push(`COMBO x${combo}`);
  texts.push(`+${points.toLocaleString()}`);
  popup = { texts, left: POPUP_MS };

  if (combo > 1 || difficult || perfect) pulseBoard();
  if (perfect) playNotes([0, 4, 7, 12, 16, 19, 24]);
  else if (difficult) playNotes(isB2B ? [0, 4, 7, 12, 16] : [0, 4, 7, 12]);
  else playNotes([0, 4]);
}

function clearLines(tspin) {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (isRowComplete(board[r])) {
      // r - cleared = fila original, antes de bajar por las ya eliminadas
      for (let c = 0; c < COLS; c++) flashCells.push([r - cleared, c]);
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    pendingPowers += Math.floor((lines + cleared) / POWER_EVERY) - Math.floor(lines / POWER_EVERY);
    if (cleared >= 4) pendingSingles++;
    lines += cleared;
    flashLeft = FLASH_MS;
    scoreClear(cleared, tspin);
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
  } else if (tspin) {
    const points = TSPIN_SCORES[0] * level;
    score += points;
    popup = { texts: [TSPIN_NAMES[0], `+${points.toLocaleString()}`], left: POPUP_MS };
    playNotes([0, 7]);
  }
  return cleared;
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  if (gy !== current.y) moveBy(0, gy - current.y);
  lockPiece();
}

function softDrop() {
  if (moveBy(0, 1)) {
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  const isPower = Boolean(POWERS[current.type]);
  const tspin = isTSpin(); // antes de fijar: necesita el tablero sin la pieza
  if (isPower) {
    applyPower(current);
  } else {
    flashCells = [];
    merge();
  }
  // un power-up que no limpia líneas ni suma ni rompe el combo
  if (!clearLines(tspin) && !isPower) combo = 0;
  spawn();
  updateHUD();
}

function spawn() {
  current = next;
  rotatedLast = false;
  if (pendingSingles > 0) {
    // la recompensa va primero; un power-up pendiente sale después
    pendingSingles--;
    next = makePiece(SINGLE, [[SINGLE]]);
  } else if (pendingPowers > 0) {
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
  comboEl.textContent = combo > 1 ? `x${combo}` : '';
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
  context.fillStyle = look.star; // los emoji ignoran el color
  context.font = `${Math.round(size * 0.55)}px sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(icon, (x + 0.5) * size, (y + 0.5) * size + 1);
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const color = COLORS[colorIndex];
  const icon = colorIndex === WILD ? '★' : POWERS[colorIndex]?.icon;
  context.save();
  if ((alpha ?? 1) < 1) {
    // ghost: solo contorno punteado
    context.globalAlpha = 0.8;
    context.strokeStyle = look.ghost || color;
    context.lineWidth = 1;
    context.setLineDash([3, 3]);
    context.strokeRect(x * size + 2.5, y * size + 2.5, size - 5, size - 5);
  } else {
    skin.draw(context, x * size, y * size, size, color, icon);
    if (icon) drawIcon(context, x, y, icon, size);
  }
  context.restore();
}

// Funciones de dibujo de los skins: (left, top) es la esquina de la celda en px.
// drawBlock ya envuelve la llamada en save/restore.
function drawFlatBlock(context, left, top, size, color) {
  context.fillStyle = color;
  context.fillRect(left + 2, top + 2, size - 4, size - 4);
}

function drawNeonBlock(context, left, top, size, color, icon) {
  const px = left + 2, py = top + 2, s = size - 4;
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
  if (icon) return;
  // núcleo brillante
  context.shadowBlur = 0;
  context.globalAlpha = 0.85;
  const inset = Math.round(size * 0.3);
  context.fillRect(left + inset, top + inset, size - inset * 2, size - inset * 2);
}

// Esquinas redondeadas simuladas: un trazo grueso con uniones redondas
function fillRounded(context, x, y, s, radius, color) {
  context.fillStyle = context.strokeStyle = color;
  context.lineJoin = 'round';
  context.lineWidth = radius * 2;
  context.strokeRect(x + radius, y + radius, s - radius * 2, s - radius * 2);
  context.fillRect(x + radius, y + radius, s - radius * 2, s - radius * 2);
}

function drawPastelBlock(context, left, top, size, color) {
  // el borde oscurecido separa los tonos suaves del tablero claro
  fillRounded(context, left + 1, top + 1, size - 2, 7, '#5a4a6e');
  context.globalAlpha = 0.6;
  fillRounded(context, left + 1, top + 1, size - 2, 7, color);
  context.globalAlpha = 1;
  fillRounded(context, left + 2.5, top + 2.5, size - 5, 6, color);
  context.fillStyle = 'rgba(255, 255, 255, 0.45)';
  context.fillRect(left + 8, top + 5, size - 16, 3);
}

// Textura de 10×10 «píxeles»: l/w = luz, s/d = sombra, b = color base
const PIXEL_TEXTURE = [
  'llllllllld',
  'lwwbbbbbbd',
  'lwbbbbbbsd',
  'lbbbsbbbbd',
  'lbbsbbbbsd',
  'lbbbbbbsbd',
  'lbbbbbsbsd',
  'lbbbbsbssd',
  'lbsbsbsssd',
  'dddddddddd',
];
const PIXEL_TONES = {
  l: 'rgba(255, 255, 255, 0.35)',
  w: 'rgba(255, 255, 255, 0.75)',
  s: 'rgba(0, 0, 0, 0.16)',
  d: 'rgba(0, 0, 0, 0.45)',
};
const pixelSprites = {}; // la textura se pinta una vez por color; luego solo se copia

function drawPixelBlock(context, left, top, size, color) {
  const key = `${color}-${size}`;
  if (!pixelSprites[key]) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = size;
    const sctx = sprite.getContext('2d');
    const p = size / PIXEL_TEXTURE.length;
    sctx.fillStyle = color;
    sctx.fillRect(0, 0, size, size);
    PIXEL_TEXTURE.forEach((row, r) => [...row].forEach((tone, c) => {
      if (!PIXEL_TONES[tone]) return;
      sctx.fillStyle = PIXEL_TONES[tone];
      sctx.fillRect(c * p, r * p, p, p);
    }));
    pixelSprites[key] = sprite;
  }
  context.drawImage(pixelSprites[key], left, top);
}

function drawGrid() {
  ctx.strokeStyle = look.grid;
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
    ctx.fillStyle = look.flash;
    for (const [r, c] of flashCells) ctx.fillRect(c * BLOCK, r * BLOCK, BLOCK, BLOCK);
    ctx.restore();
  }

  drawPopup();
}

function drawPopup() {
  if (!popup) return;
  const t = popup.left / POPUP_MS; // 1 → 0
  ctx.save();
  ctx.globalAlpha = Math.min(1, t * 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.font = '800 24px Menlo, Consolas, monospace';
  ctx.strokeStyle = look.popupEdge;
  ctx.fillStyle = look.popup;
  popup.texts.forEach((text, i) => {
    const y = canvas.height * 0.35 + i * 32 - (1 - t) * 40;
    ctx.strokeText(text, canvas.width / 2, y);
    ctx.fillText(text, canvas.width / 2, y);
  });
  ctx.restore();
}

function pulseBoard() {
  canvas.classList.remove('pulse');
  void canvas.offsetWidth; // reinicia la animación si ya estaba en curso
  canvas.classList.add('pulse');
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

// ---- Sonido ----
let audioCtx = null;
let muted = false;
try { muted = localStorage.getItem('muted') === '1'; } catch (e) {}

// Los navegadores solo permiten audio tras un gesto: se llama desde keydown
function unlockAudio() {
  if (muted) return;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!audioCtx && AudioCtor) audioCtx = new AudioCtor();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

// Arpegio en semitonos; el tono sube con el combo (hasta una octava)
function playNotes(semitones) {
  if (muted || !audioCtx) return;
  const shift = Math.min(12, Math.max(0, combo - 1) * 2);
  semitones.forEach((semi, i) => {
    const start = audioCtx.currentTime + i * 0.07;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.value = 330 * 2 ** ((semi + shift) / 12);
    gain.gain.setValueAtTime(0.06, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + 0.18);
  });
}

function updateSoundLabel() {
  soundLabelEl.textContent = muted ? 'mudo' : 'sonido';
}

function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('muted', muted ? '1' : '0'); } catch (e) {}
  updateSoundLabel();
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
    overlay.classList.add('hidden');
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
  if (popup && (popup.left -= dt) <= 0) popup = null;
  if (freezeLeft > 0) {
    // congelado: no hay caída automática, pero el jugador sigue moviendo
    freezeLeft = Math.max(0, freezeLeft - dt);
    updatePowerStatus();
  } else {
    dropAccum += dt;
  }
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!moveBy(0, 1)) lockPiece();
  }
  draw();
  if (!gameOver) animId = requestAnimationFrame(loop);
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
  pendingSingles = 0;
  combo = 0;
  b2b = false;
  popup = null;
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
  if (e.target.matches?.('input, select')) return; // teclas del propio campo
  if (e.code === 'KeyM') toggleMute();
  unlockAudio();
  if (e.code === 'KeyP') { togglePause(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      moveBy(-1, 0);
      break;
    case 'ArrowRight':
      moveBy(1, 0);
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

// ---- Skin ----
const skinSelect = document.getElementById('skin-select');
let chosenSkin = null; // null = sin preferencia: lo decide el modo claro/oscuro
try { chosenSkin = localStorage.getItem('skin'); } catch (e) {}
if (!Object.keys(SKINS).includes(chosenSkin)) chosenSkin = null;

function applySkin() {
  const id = chosenSkin || (lightTheme ? 'retro' : 'neon'); // igual que en index.html
  skin = SKINS[id];
  look = lightTheme ? skin.light : skin.dark;
  COLORS = look.colors;
  document.documentElement.dataset.skin = id;
  skinSelect.value = id;
  // repintar aunque el juego esté en pausa o terminado
  if (current && next) { draw(); drawNext(); }
}

skinSelect.addEventListener('change', () => {
  chosenSkin = skinSelect.value;
  try { localStorage.setItem('skin', chosenSkin); } catch (e) {}
  applySkin();
  skinSelect.blur(); // devuelve Space y las flechas al juego
});

// Cerrar la lista sin cambiar de skin no dispara `change`: el foco se suelta con
// Escape o, si se abrió con el ratón, con la primera tecla tras cerrarla
let skinByPointer = false;
skinSelect.addEventListener('pointerdown', () => { skinByPointer = true; });
skinSelect.addEventListener('blur', () => { skinByPointer = false; });
skinSelect.addEventListener('keydown', e => {
  let open = true; // sin soporte de :open solo queda Escape
  try { open = skinSelect.matches(':open'); } catch (err) {}
  if (e.code === 'Escape' || (skinByPointer && !open)) {
    e.preventDefault();
    skinSelect.blur();
  }
});

// ---- Tema claro / oscuro ----
const themeBtn = document.getElementById('theme-toggle');
const lightQuery = window.matchMedia('(prefers-color-scheme: light)');

function storedTheme() {
  try { return localStorage.getItem('theme'); } catch (e) { return null; }
}

function applyTheme(theme) {
  lightTheme = theme === 'light';
  document.documentElement.dataset.theme = theme;
  themeBtn.textContent = lightTheme ? 'Modo oscuro' : 'Modo claro';
  themeBtn.setAttribute('aria-pressed', String(lightTheme));
  applySkin(); // el aspecto del skin depende del modo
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

updateSoundLabel();
init();
