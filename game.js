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
  updateBest();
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
  ctx.strokeStyle = lightTheme ? '#ffffff' : '#07020f';
  ctx.fillStyle = lightTheme ? '#c2255c' : '#f5ff3a';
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

// ---- Records ----
const MAX_RECORDS = 5;
const NAME_MAX = 12;
const recordsBody = document.getElementById('records-body');
const recordsBest = document.getElementById('records-best');
const recordForm = document.getElementById('record-form');
const recordName = document.getElementById('record-name');
const recordsResetBtn = document.getElementById('records-reset');

function readJSON(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
}

function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}

function cleanName(name) {
  return [...name.trim()].slice(0, NAME_MAX).join('').trim() || 'Jugador';
}

function loadRecords() {
  const data = readJSON('records');
  if (!Array.isArray(data)) return [];
  return data
    .filter(r => r && typeof r.name === 'string' && Number.isFinite(r.score) && r.score > 0)
    .map(r => ({ name: cleanName(r.name), score: r.score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RECORDS);
}

function loadBest() {
  const data = readJSON('recordsBest');
  const count = v => (Number.isInteger(v) && v > 0 ? v : 0);
  return { combo: count(data?.combo), lines: count(data?.lines) };
}

let records = loadRecords();
let best = loadBest();      // mejor combo y máximo de líneas en una partida
let currentRecord = null;   // entrada de la última partida, para resaltarla
let recordPending = false;  // currentRecord aún espera el nombre del jugador

// Se guarda en cada limpieza: así cuenta aunque la partida se abandone
function updateBest() {
  if (combo <= best.combo && lines <= best.lines) return;
  best = { combo: Math.max(best.combo, combo), lines: Math.max(best.lines, lines) };
  writeJSON('recordsBest', best);
}

function renderRecords() {
  recordsBody.replaceChildren();
  records.forEach((record, i) => {
    const row = recordsBody.insertRow();
    row.classList.toggle('current', record === currentRecord);
    for (const text of [i + 1, record.name, record.score.toLocaleString()])
      row.insertCell().textContent = text;
  });
  if (!records.length) recordsBody.insertRow().insertCell().textContent = 'Sin records todavía';
  recordsBest.textContent = `Mejor combo: x${best.combo} · Líneas: ${best.lines}`;
  recordForm.hidden = !recordPending;
  recordsResetBtn.hidden = !records.length && !best.combo && !best.lines;
}

// Guarda ya la partida con el nombre por defecto; saveRecord() pone el definitivo
function addRecord() {
  if (score > 0 && (records.length < MAX_RECORDS || score > records[MAX_RECORDS - 1].score)) {
    currentRecord = { name: cleanName(''), score };
    recordPending = true;
    recordName.value = '';
    records = [...records, currentRecord].sort((a, b) => b.score - a.score).slice(0, MAX_RECORDS);
    writeJSON('records', records);
  }
  renderRecords();
}

function saveRecord() {
  if (!recordPending) return;
  recordPending = false;
  currentRecord.name = cleanName(recordName.value);
  writeJSON('records', records);
  renderRecords();
}

recordForm.addEventListener('submit', e => {
  e.preventDefault();
  saveRecord();
});

// Otra pestaña cambió los records: recargar para no pisarlos al guardar
window.addEventListener('storage', () => {
  records = loadRecords();
  best = loadBest();
  if (currentRecord) {
    const { name, score } = currentRecord;
    currentRecord = records.find(r => r.name === name && r.score === score) || null;
  }
  recordPending = recordPending && currentRecord !== null;
  renderRecords();
});

recordsResetBtn.addEventListener('click', () => {
  if (!confirm('¿Borrar todos los records?')) return;
  // descarta también la entrada pendiente, para que no reaparezca al reiniciar
  records = [];
  best = { combo: 0, lines: 0 };
  currentRecord = null;
  recordPending = false;
  try {
    localStorage.removeItem('records');
    localStorage.removeItem('recordsBest');
  } catch (e) {}
  renderRecords();
});

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.dataset.mode = 'gameover';
  addRecord();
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
    overlay.dataset.mode = 'pause';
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
  saveRecord(); // si se reinicia sin guardar
  currentRecord = null;
  renderRecords();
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
  if (e.target.matches?.('input, select')) return;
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

updateSoundLabel();
init();
