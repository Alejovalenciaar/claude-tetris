# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks, sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: abrir el archivo directamente](#opción-1-abrir-el-archivo-directamente)
    - [Opción 2: servidor local (recomendado)](#opción-2-servidor-local-recomendado)
  - [Controles](#controles)
  - [Power-ups](#power-ups)
  - [Combos y bonus](#combos-y-bonus)
  - [Skins](#skins)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `game.js`](#3-gamejs)
    - [Flujo del juego](#flujo-del-juego)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Es una versión jugable del Tetris clásico con todas las mecánicas que esperarías:

- Tablero de **10 × 20** celdas.
- Las **7 piezas estándar** (I, O, T, S, Z, J, L) con colores diferenciados.
- **Pieza reto: la tuerca**, un bloque de 3×3 con un hueco vacío en el centro que complica completar líneas.
- **Pentominós** (+, U, Y): piezas de 5 bloques que aparecen ocasionalmente (10 %).
- **Pieza 1×1** (_single_): recompensa en `NEXT` tras un Tetris (4 o más líneas a la vez).
- **Rotación** con _wall kicks_ básicos (pequeños desplazamientos para que la pieza pueda rotar pegada a la pared).
- **Soft drop** (bajada acelerada) y **hard drop** (caída instantánea).
- **Pieza fantasma** (_ghost piece_): muestra dónde aterrizará la pieza actual.
- **Vista previa** de la siguiente pieza.
- **Sistema de puntuación** clásico de Tetris (100 / 300 / 500 / 800 multiplicado por nivel).
- **Combos, T-spin, B2B y Perfect Clear** con efectos visuales y sonoros (ver [Combos y bonus](#combos-y-bonus)).
- **Niveles** que aumentan cada 10 líneas y aceleran la caída.
- **Power-ups**: cada 5 líneas la siguiente pieza es un bloque especial (ver [Power-ups](#power-ups)).
- **Skins**: Retro, Neon, Pastel y Pixel art (ver [Skins](#skins)).
- **Pausa** y **Game Over** con opción de reinicio.

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes dos opciones:

### Opción 1: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 2: servidor local (recomendado)

Cualquier servidor estático funciona. Algunos ejemplos:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador.

---

## Controles

| Tecla     | Acción                            |
| --------- | --------------------------------- |
| `←` / `→` | Mover la pieza horizontalmente    |
| `↑` o `X` | Rotar la pieza en sentido horario |
| `↓`       | Soft drop (bajar más rápido)      |
| `Espacio` | Hard drop (caída instantánea)     |
| `P`       | Pausar / reanudar                 |
| `M`       | Activar / silenciar el sonido     |

---

## Power-ups

Cada 5 líneas aparece en `NEXT` un bloque especial de 1×1, elegido al azar. Su efecto se activa al aterrizar y el bloque desaparece.

| Power-up    | Efecto                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------- |
| 💣 Bomba    | Destruye el área 3×3 centrada en donde aterriza                                                 |
| ⚡ Rayo     | Limpia la fila y la columna completas                                                           |
| 🎨 Tinte    | Convierte en comodines (★) los bloques del color que tiene debajo, o del más abundante si no hay |
| ⬇️ Gravedad | Compacta los huecos de todas las columnas                                                       |
| ❄️ Congelar | Pausa la caída automática 5 s; puedes seguir moviendo la pieza                                  |

Cada **comodín** cubre un hueco de su fila: la fila se limpia si tiene tantos comodines como huecos, o más. Bomba y Rayo dan 10 puntos por bloque destruido × nivel.

---

## Combos y bonus

Puntos por limpieza = `(base × B2B × combo + Perfect Clear) × nivel`

| Jugada        | Efecto                                                                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Combo         | Limpiar líneas en turnos consecutivos multiplica por x2, x3, x4… Un turno sin líneas lo reinicia (los power-ups no lo rompen) |
| T-spin        | Base 400 / 800 / 1200 / 1600 con 0 / 1 / 2 / 3 líneas. La T debe terminar con un giro y tener 3 de sus 4 esquinas ocupadas |
| B2B           | ×1.5 si dos limpiezas seguidas son Tetris o T-spin; una limpieza normal corta la cadena                                 |
| Perfect Clear | +2000 si el tablero queda vacío al limpiar líneas                                                                       |

---

## Skins

El selector **Skin**, junto al botón de modo claro/oscuro, cambia el aspecto al instante, también en pausa:

| Skin      | Aspecto                                           |
| --------- | ------------------------------------------------- |
| Retro     | Bloques cuadrados de color plano                  |
| Neon      | Tablero negro y bloques con brillo (`shadowBlur`) |
| Pastel    | Colores suaves y esquinas redondeadas             |
| Pixel art | Textura de píxeles dibujada sobre cada bloque     |

El modo claro/oscuro cambia la página; el skin cambia bloques, tablero y acentos. La elección se guarda en `localStorage.skin`. Sin elección guardada, el modo oscuro usa Neon y el claro, Retro.

Para añadir un skin: una entrada en `SKINS` (`game.js`) con su función `draw` y sus aspectos `dark` y `light`, una `<option>` y su nombre en el script inicial de `index.html`, y su bloque `data-skin` en `style.css`.

---

## Cómo funciona

El juego se compone de tres archivos que cooperan:

### 1. `index.html`

Define la estructura visual:

- Un `<canvas id="board">` de **300 × 600** píxeles donde se renderiza el tablero.
- Un panel lateral con `SCORE`, `LINES`, `LEVEL`, vista de la siguiente pieza y la lista de controles.
- Un overlay para los estados **PAUSA** y **GAME OVER**.

### 2. `style.css`

Aporta el aspecto visual con estética _dark / retro arcade_: fondo oscuro, tipografía monoespaciada para los marcadores y _backdrop blur_ en los overlays.

### 3. `game.js`

Contiene toda la lógica del juego. A grandes rasgos:

- **Modelo del tablero**: una matriz `ROWS × COLS` donde cada celda guarda `0` (vacía) o un índice de color (1–8 para las piezas, 9 para el comodín, 15–17 para los pentominós y 18 para el 1×1).
- **Piezas**: definidas como matrices cuadradas. Para rotar se calcula la transposición + reverso de filas (`rotateCW`).
- **Detección de colisiones** (`collide`): comprueba que ninguna celda de la pieza salga del tablero ni se solape con bloques ya fijados.
- **Wall kicks** (`tryRotate`): si la rotación choca, intenta desplazar la pieza ±1 y ±2 columnas antes de descartar el giro.
- **Game loop** (`loop`): basado en `requestAnimationFrame`, acumula el tiempo transcurrido y baja la pieza una fila cuando se supera `dropInterval`.
- **Limpieza de líneas** (`clearLines`): recorre el tablero de abajo hacia arriba; cada fila completa se elimina y se inserta una vacía en la cima.
- **Puntuación**: usa la tabla clásica `[0, 100, 300, 500, 800]` multiplicada por el nivel actual; el hard drop suma 2 puntos por celda recorrida y el soft drop 1 punto por fila.
- **Nivel y velocidad**: el nivel sube cada 10 líneas; la velocidad de caída se calcula como `max(100, 1000 − (level − 1) × 90)` milisegundos.
- **Ghost piece** (`ghostY`): proyecta la posición final de la pieza actual hacia abajo y la dibuja como contorno punteado.

### Flujo del juego

```
init()
  ├─ createBoard()                  → matriz vacía
  ├─ next = randomPiece()
  ├─ spawn()                        → mueve next a current y genera nueva next
  └─ requestAnimationFrame(loop)
        ↓
   loop(timestamp)
     ├─ acumula dt
     ├─ si dt ≥ dropInterval → baja la pieza o llama a lockPiece()
     ├─ draw()  (grid + tablero + ghost + pieza actual)
     └─ requestAnimationFrame(loop)

   keydown → mover / rotar / soft-drop / hard-drop / pausa
```

Cuando una pieza recién generada ya colisiona al aparecer (`spawn`), se dispara `endGame()` y se muestra el overlay de **Game Over**.

---

## Tecnologías

- **HTML5** — marcado y dos elementos `<canvas>` (tablero y vista previa).
- **CSS3** — _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla** — `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API** — para todo el renderizado del juego.
- **`requestAnimationFrame`** — para el bucle de juego sincronizado con el navegador.

**Sin dependencias.** No hay `package.json`, ni bundler, ni transpilador.

---

## Estructura del proyecto

```
03-tetris/
├── index.html      # Estructura del DOM y canvas
├── style.css       # Estilos del juego (dark theme)
├── game.js         # Toda la lógica del Tetris (~300 líneas)
└── README.md
```

---

## Personalización

Algunos parámetros fáciles de tunear en `game.js`:

| Constante      | Significado                              | Por defecto           |
| -------------- | ---------------------------------------- | --------------------- |
| `COLS`         | Columnas del tablero                     | `10`                  |
| `ROWS`         | Filas del tablero                        | `20`                  |
| `BLOCK`        | Tamaño en píxeles de cada celda          | `30`                  |
| `SKINS`        | Paletas (18 colores), rejilla y dibujo   | 4 skins               |
| `LINE_SCORES`  | Puntos por 1, 2, 3 o 4 líneas eliminadas | `[0,100,300,500,800]` |
| `POWER_EVERY`  | Líneas entre power-ups                   | `5`                   |
| `PENTOMINO_CHANCE` | Probabilidad de pentominó            | `0.1`                 |
| `FREEZE_MS`    | Duración de Congelar en ms               | `5000`                |
| `dropInterval` | Velocidad inicial de caída en ms         | `1000`                |

> Si cambias `COLS`, `ROWS` o `BLOCK`, recuerda ajustar también `width` y `height` del `<canvas id="board">` en `index.html` para que coincida (`COLS × BLOCK` × `ROWS × BLOCK`).

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.
