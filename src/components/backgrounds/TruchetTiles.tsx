import {
  ACCENT_COLORS,
  createBackground,
  MAIN_COLOR,
  type Scene,
} from '@/components/backgrounds/createBackground';
import { randomInt } from '@/components/backgrounds/random';

// How prominent the background is. Page text sits directly on top of it, so keep
// these low
const adjustable = {
  // Opacity of the open paths
  lineOpacity: 0.09,
  // Opacity of the coloured loops
  loopOpacity: 0.17,
  // Thickness of the lines in px
  lineWidth: 1.25,
};

// Square tiles with two quarter circles each, which join up into long winding
// paths. Tiles turn now and then and reconnect them, and a path that closes
// into a loop takes on a colour. Tiles turn under the pointer, and clicks send
// out a wave of turns

const TILE_SIZE = 52;

// Timing in seconds
const TURN_DURATION = 0.7;
const TURN_INTERVAL = 0.35;

// Arcs are drawn in batches of similar colour strength
const STRENGTH_LEVELS = 6;

const WAVE_SPEED = 520; // px per second
const WAVE_RADIUS = 340;

// Sides of a tile, clockwise from the top
const OFFSETS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

// Where a path entering at each side comes out again, for both orientations
const EXITS = [
  [3, 2, 1, 0], // top-left and bottom-right corners
  [1, 0, 3, 2], // top-right and bottom-left corners
];

const createScene = (): Scene => {
  let columns = 0;
  let rows = 0;
  // Orientation of each tile, 0 or 1
  let tiles = new Uint8Array(0);
  // Progress of the current turn, 1 when at rest
  let turns = new Float32Array(0);
  // Two arcs per tile, the one touching the top side first
  let loopColors = new Int8Array(0);
  let strengths = new Float32Array(0);
  let waves: { x: number; y: number; radius: number }[] = [];
  let untilTurn = 0;
  let pointerTile = -1;

  // Follow every path, and give those that return to their start a colour
  const findLoops = () => {
    const visited = new Uint8Array(tiles.length * 2);
    loopColors = new Int8Array(tiles.length * 2).fill(-1);

    for (let start = 0; start < visited.length; start++) {
      if (visited[start]) continue;
      const path: number[] = [];
      let column = (start >> 1) % columns;
      let row = Math.floor((start >> 1) / columns);
      let side = start & 1 ? 2 : 0;
      let closed = false;

      while (column >= 0 && row >= 0 && column < columns && row < rows) {
        const tile = row * columns + column;
        const exits = EXITS[tiles[tile]];
        const arc = tile * 2 + (side === 0 || exits[side] === 0 ? 0 : 1);
        if (arc === start && path.length > 0) {
          closed = true;
          break;
        }
        path.push(arc);
        visited[arc] = 1;

        const exit = exits[side];
        column += OFFSETS[exit][0];
        row += OFFSETS[exit][1];
        side = (exit + 2) % 4;
      }

      if (!closed) continue;
      // Depends on the place only, so a loop keeps its colour
      const color = Math.floor(path[0] / 2) % ACCENT_COLORS.length;
      for (const arc of path) loopColors[arc] = color;
    }
  };

  const turn = (tile: number) => {
    if (turns[tile] < 1) return false;
    tiles[tile] = 1 - tiles[tile];
    turns[tile] = 0;
    return true;
  };

  return {
    resize: (width, height) => {
      const nextColumns = Math.ceil(width / TILE_SIZE);
      const nextRows = Math.ceil(height / TILE_SIZE);
      const next = new Uint8Array(nextColumns * nextRows);
      for (let i = 0; i < next.length; i++) {
        const column = i % nextColumns;
        const row = Math.floor(i / nextColumns);
        next[i] =
          column < columns && row < rows
            ? tiles[row * columns + column]
            : randomInt(2);
      }
      tiles = next;
      columns = nextColumns;
      rows = nextRows;
      turns = new Float32Array(tiles.length).fill(1);
      pointerTile = -1;
      findLoops();
      strengths = Float32Array.from(loopColors, (color) => (color < 0 ? 0 : 1));
    },

    step: (delta, _time, pointer) => {
      let changed = false;

      untilTurn -= delta;
      if (untilTurn <= 0) {
        untilTurn = TURN_INTERVAL;
        changed = turn(randomInt(tiles.length)) || changed;
      }

      if (pointer.strength > 0.05) {
        const column = Math.floor(pointer.x / TILE_SIZE);
        const row = Math.floor(pointer.y / TILE_SIZE);
        const tile = row * columns + column;
        if (tile !== pointerTile && column < columns && row < rows) {
          pointerTile = tile;
          changed = turn(tile) || changed;
        }
      }

      for (const wave of waves) {
        const previous = wave.radius;
        wave.radius += WAVE_SPEED * delta;
        for (let i = 0; i < tiles.length; i++) {
          const distance = Math.hypot(
            ((i % columns) + 0.5) * TILE_SIZE - wave.x,
            (Math.floor(i / columns) + 0.5) * TILE_SIZE - wave.y,
          );
          if (distance >= previous && distance < wave.radius) {
            changed = turn(i) || changed;
          }
        }
      }
      waves = waves.filter(({ radius }) => radius < WAVE_RADIUS);

      if (changed) findLoops();

      for (let i = 0; i < turns.length; i++) {
        if (turns[i] < 1) {
          turns[i] = Math.min(1, turns[i] + delta / TURN_DURATION);
        }
      }
      for (let i = 0; i < strengths.length; i++) {
        const target = loopColors[i] < 0 ? 0 : 1;
        strengths[i] += (target - strengths[i]) * 0.1;
      }
    },

    draw: (ctx) => {
      const createLevels = () =>
        Array.from({ length: STRENGTH_LEVELS + 1 }, () => new Path2D());
      const main = createLevels();
      const accents = ACCENT_COLORS.map(createLevels);
      const radius = TILE_SIZE / 2;

      for (let tile = 0; tile < tiles.length; tile++) {
        const x = ((tile % columns) + 0.5) * TILE_SIZE;
        const y = (Math.floor(tile / columns) + 0.5) * TILE_SIZE;
        const t = turns[tile];
        const eased = t * t * (3 - 2 * t);
        // Angle of the tile: a quarter turn that ends at its orientation
        const angle = ((tiles[tile] - 1 + eased) * Math.PI) / 2;

        for (let arc = 0; arc < 2; arc++) {
          const i = tile * 2 + arc;
          const level = Math.round(strengths[i] * STRENGTH_LEVELS);
          const color = loopColors[i];
          // Arcs that just left a loop fade straight to the main colour
          const path = color < 0 ? main[level] : accents[color][level];

          // Corner the arc is centred on, seen from the middle of the tile
          const corner = angle - (Math.PI * 3) / 4 + arc * Math.PI;
          const cx = x + Math.cos(corner) * radius * Math.SQRT2;
          const cy = y + Math.sin(corner) * radius * Math.SQRT2;
          const from = corner + Math.PI - Math.PI / 4;
          path.moveTo(
            cx + Math.cos(from) * radius,
            cy + Math.sin(from) * radius,
          );
          path.arc(cx, cy, radius, from, from + Math.PI / 2);
        }
      }

      ctx.lineWidth = adjustable.lineWidth;
      ctx.lineCap = 'butt';
      [main, ...accents].forEach((levels, color) => {
        ctx.strokeStyle = [MAIN_COLOR, ...ACCENT_COLORS][color];
        levels.forEach((path, level) => {
          ctx.globalAlpha =
            adjustable.lineOpacity +
            ((adjustable.loopOpacity - adjustable.lineOpacity) * level) /
              STRENGTH_LEVELS;
          ctx.stroke(path);
        });
      });
    },

    click: (x, y) => {
      waves = [...waves.slice(-2), { x, y, radius: 0 }];
    },
  };
};

export default createBackground(createScene);
