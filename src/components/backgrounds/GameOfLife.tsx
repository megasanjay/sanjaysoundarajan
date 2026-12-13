// Remount on every edit: in Strict Mode, hot reloading doesn't re-run effects, so
// the old animation would keep running
// @refresh reset
import { useEffect, useRef } from 'react';

// How prominent the background is. Page text sits directly on top of it, so keep
// these low
const adjustable = {
  // Opacity of the cells
  cellOpacity: 0.1,
  // Size of the square drawn in each 14px cell
  squareSize: 9,
};

// Conway's Game of Life on a board that wraps around at the edges. Cells are
// born in an accent colour and grey as they age. The pointer leaves living
// cells behind, clicks release gliders, and a new pattern drops in now and then
// so the board never settles

// Cell pitch and the corner radius of the square drawn inside it, in px
const CELL_SIZE = 14;
const SQUARE_RADIUS = 2;

const FRAME_INTERVAL = 1000 / 30;
// Timing in seconds
const GENERATION_INTERVAL = 0.45;
const PATTERN_INTERVAL = 4;

// Share of cells alive on a fresh board
const INITIAL_DENSITY = 0.16;
// Generations played before the first frame, to get past the initial noise
const WARM_UP = 30;
// Chance of each cell around the pointer coming to life
const POINTER_DENSITY = 0.3;

// Per-frame easing of newborn cells. Quick, because dead cells vanish at once and
// a slow fade in would make the whole board dim at every generation
const FADE_IN = 0.4;
// Generations a cell keeps its birth colour
const YOUNG_AGE = 4;

const GLIDER = ['.#.', '..#', '###'];
// Small patterns that keep growing for a long time
const PATTERNS = [
  GLIDER,
  ['.##', '##.', '.#.'], // R-pentomino
  ['.#.....', '...#...', '##..###'], // Acorn
];

interface Board {
  columns: number;
  rows: number;
  // Generations each cell has been alive, 0 when dead
  ages: Uint8Array;
}

// Kept outside the component so the game carries on where it was when
// navigating between pages
let savedBoard: Board | null = null;

const step = ({ columns, rows, ages }: Board): Board => {
  const next = new Uint8Array(ages.length);

  for (let row = 0; row < rows; row++) {
    const above = ((row + rows - 1) % rows) * columns;
    const here = row * columns;
    const below = ((row + 1) % rows) * columns;

    for (let column = 0; column < columns; column++) {
      const left = (column + columns - 1) % columns;
      const right = (column + 1) % columns;
      const neighbours =
        Number(ages[above + left] > 0) +
        Number(ages[above + column] > 0) +
        Number(ages[above + right] > 0) +
        Number(ages[here + left] > 0) +
        Number(ages[here + right] > 0) +
        Number(ages[below + left] > 0) +
        Number(ages[below + column] > 0) +
        Number(ages[below + right] > 0);

      const age = ages[here + column];
      if (neighbours === 3 || (neighbours === 2 && age > 0)) {
        next[here + column] = Math.min(255, age + 1);
      }
    }
  }

  return { columns, rows, ages: next };
};

const createBoard = (columns: number, rows: number) => {
  let board: Board = {
    columns,
    rows,
    ages: Uint8Array.from({ length: columns * rows }, () =>
      Math.random() < INITIAL_DENSITY ? 1 : 0,
    ),
  };
  for (let i = 0; i < WARM_UP; i++) board = step(board);
  return board;
};

// Fit a board to a new size, keeping the cells that still have a place
const resizeBoard = (board: Board, columns: number, rows: number): Board => {
  if (board.columns === columns && board.rows === rows) return board;

  const resized = createBoard(columns, rows);
  for (let row = 0; row < Math.min(rows, board.rows); row++) {
    for (let column = 0; column < Math.min(columns, board.columns); column++) {
      resized.ages[row * columns + column] =
        board.ages[row * board.columns + column];
    }
  }
  return resized;
};

// Place a pattern in a random orientation
const addPattern = (
  board: Board,
  pattern: string[],
  column: number,
  row: number,
) => {
  const { columns, rows, ages } = board;
  const flipX = Math.random() < 0.5 ? -1 : 1;
  const flipY = Math.random() < 0.5 ? -1 : 1;

  pattern.forEach((line, dy) => {
    Array.from(line).forEach((cell, dx) => {
      if (cell !== '#') return;
      const x = (column + dx * flipX + columns) % columns;
      const y = (row + dy * flipY + rows) % rows;
      ages[y * columns + x] = 1;
    });
  });
};

export default function GameOfLife({
  cellColor = '#64748b',
  accentColors = ['#f97316', '#10b981'],
}: {
  // Colour of cells that have been alive for a while
  cellColor?: string;
  // Newborn cells take one of these
  accentColors?: string[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // Joined so a new array with the same colours doesn't restart the effect
  const accentKey = accentColors.join('|');

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const accents = accentKey.split('|');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let width = 0;
    let height = 0;
    let board: Board = { columns: 0, rows: 0, ages: new Uint8Array(0) };
    // Drawn strength of each cell: eases in at birth, drops to 0 at death
    let glow = new Float32Array(0);
    let colors: string[] = [];

    let animationId = 0;
    let lastFrame = 0;
    let nextGenerationAt = 0;
    let nextPatternAt = performance.now() / 1000 + PATTERN_INTERVAL;
    let pointerCell = -1;

    const setBoard = (next: Board) => {
      board = next;
      savedBoard = next;
    };

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;

      // The background is fixed to the viewport, so size the canvas to the
      // window rather than the page (which keeps growing as images load)
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const columns = Math.ceil(width / CELL_SIZE);
      const rows = Math.ceil(height / CELL_SIZE);
      setBoard(
        savedBoard
          ? resizeBoard(savedBoard, columns, rows)
          : createBoard(columns, rows),
      );
      glow = Float32Array.from(board.ages, (age) => (age > 0 ? 1 : 0));
      colors = Array.from({ length: columns * rows }, () => cellColor);
    };

    const updateCells = () => {
      for (let i = 0; i < glow.length; i++) {
        const age = board.ages[i];
        glow[i] = age > 0 ? glow[i] + (1 - glow[i]) * FADE_IN : 0;

        if (age > YOUNG_AGE) {
          colors[i] = cellColor;
        } else if (age > 0) {
          // Diagonal bands, so neighbours born together share a colour
          const band = Math.floor(
            ((i % board.columns) + Math.floor(i / board.columns)) / 12,
          );
          colors[i] = accents[band % accents.length];
        }
      }
    };

    const draw = () => {
      const inset = (CELL_SIZE - adjustable.squareSize) / 2;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < glow.length; i++) {
        if (glow[i] < 0.03) continue;
        ctx.globalAlpha = glow[i] * adjustable.cellOpacity;
        ctx.fillStyle = colors[i];
        ctx.beginPath();
        ctx.roundRect(
          (i % board.columns) * CELL_SIZE + inset,
          Math.floor(i / board.columns) * CELL_SIZE + inset,
          adjustable.squareSize,
          adjustable.squareSize,
          SQUARE_RADIUS,
        );
        ctx.fill();
      }
    };

    const frame = (now: number) => {
      animationId = requestAnimationFrame(frame);
      // The small allowance stops 60Hz screens from missing every other slot
      if (now - lastFrame < FRAME_INTERVAL - 2) return;
      lastFrame = now;

      const time = now / 1000;
      if (time >= nextPatternAt) {
        nextPatternAt = time + PATTERN_INTERVAL;
        addPattern(
          board,
          PATTERNS[Math.floor(Math.random() * PATTERNS.length)],
          Math.floor(Math.random() * board.columns),
          Math.floor(Math.random() * board.rows),
        );
      }
      if (time >= nextGenerationAt) {
        nextGenerationAt = time + GENERATION_INTERVAL;
        setBoard(step(board));
      }

      updateCells();
      draw();
    };

    // Start or stop to match the reduced motion setting
    const restart = () => {
      cancelAnimationFrame(animationId);
      updateCells();
      draw();
      if (!reducedMotion.matches) animationId = requestAnimationFrame(frame);
    };

    const handleResize = () => {
      // Mobile address bars change the height while scrolling; only rebuild
      // when the canvas no longer covers the viewport
      if (window.innerWidth === width && window.innerHeight <= height) return;
      resize();
      restart();
    };

    const handlePointerMove = (event: PointerEvent) => {
      // Touch drags are scrolling, not pointing
      if (event.pointerType === 'touch' || reducedMotion.matches) return;

      const column = Math.floor(event.clientX / CELL_SIZE);
      const row = Math.floor(event.clientY / CELL_SIZE);
      const cell = row * board.columns + column;
      if (cell === pointerCell) return;
      pointerCell = cell;

      for (let y = row - 1; y <= row + 1; y++) {
        for (let x = column - 1; x <= column + 1; x++) {
          if (x < 0 || y < 0 || x >= board.columns || y >= board.rows) continue;
          const i = y * board.columns + x;
          if (board.ages[i] === 0 && Math.random() < POINTER_DENSITY) {
            board.ages[i] = 1;
          }
        }
      }
    };

    const handleClick = (event: MouseEvent) => {
      // Keyboard activation reports a click with no position
      if (event.detail === 0 || reducedMotion.matches) return;
      const column = Math.floor(event.clientX / CELL_SIZE);
      const row = Math.floor(event.clientY / CELL_SIZE);
      for (const [dx, dy] of [
        [-5, -5],
        [5, -5],
        [-5, 5],
        [5, 5],
      ]) {
        addPattern(
          board,
          GLIDER,
          column + dx + board.columns,
          row + dy + board.rows,
        );
      }
    };

    resize();
    restart();

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('click', handleClick);
    reducedMotion.addEventListener('change', restart);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('click', handleClick);
      reducedMotion.removeEventListener('change', restart);
    };
  }, [cellColor, accentKey]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden bg-white"
    >
      <canvas ref={canvasRef} className="block" />
    </div>
  );
}
