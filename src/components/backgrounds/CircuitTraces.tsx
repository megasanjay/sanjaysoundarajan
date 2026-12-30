import {
  ACCENT_COLORS,
  createBackground,
  MAIN_COLOR,
  type Scene,
} from '@/components/backgrounds/createBackground';
import {
  randomBetween,
  randomInt,
  shuffle,
} from '@/components/backgrounds/random';

// How prominent the background is. Page text sits directly on top of it, so keep
// these low
const adjustable = {
  // Opacity of the traces
  traceOpacity: 0.14,
  // Opacity of the rings at their ends
  ringOpacity: 0.24,
  // Opacity of the pulses that travel along them
  pulseOpacity: 0.35,
  // Added to traces near the pointer
  highlightOpacity: 0.18,
  // Thickness of the traces in px
  traceWidth: 1,
  // Thickness of the pulses in px
  pulseWidth: 1.5,
};

// A circuit board that keeps rerouting itself. Traces run straight or at 45°,
// never cross, and carry pulses from one end to the other. Traces near the
// pointer light up and send pulses, and clicks route new traces outwards, joining
// them to rings that are already there where possible

// Distance between traces in px
const GRID_SIZE = 20;
// Grid points per trace
const POINTS_PER_TRACE = 34;

// Lengths in grid steps
const MIN_STEPS = 5;
const MAX_STEPS = 34;
const TURN_CHANCE = 0.14;

// How far clicks look for rings to join, in grid steps. A turn counts as extra
// steps, which keeps the traces from zigzagging
const MAX_JOIN_COST = 18;
const JOIN_TURN_COST = 2;
// Grid steps around a click that are cleared
const CLEAR_STEPS = 2;

// px per second
const ROUTE_SPEED = 320;
const PULSE_SPEED = 190;
const PULSE_LENGTH = 34;

// Timing in seconds
const MIN_LIFE = 18;
const MAX_LIFE = 45;
const FADE_DURATION = 3;
const ROUTE_INTERVAL = 0.12;

const VIA_RADIUS = 3;

const POINTER_RADIUS = 70;

// Clockwise from the right, in steps of 45°
const DIRECTIONS = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

interface Trace {
  // Grid points it occupies, and the same points in px. Traces cleared by a
  // click give up their grid points while they fade out
  cells: number[];
  points: [number, number][];
  path: Path2D;
  length: number;
  color: string;
  age: number;
  life: number;
  // Distance travelled by each pulse
  pulses: number[];
  untilPulse: number;
  highlight: number;
}

const createScene = (): Scene => {
  let columns = 0;
  let rows = 0;
  // Traces on each grid point. Joined traces share the one under their ring
  let used = new Uint8Array(0);
  let traces: Trace[] = [];
  let untilRoute = 0;

  const isFree = (column: number, row: number) =>
    column >= 0 &&
    row >= 0 &&
    column < columns &&
    row < rows &&
    !used[row * columns + column];

  const route = (column: number, row: number, heading: number) => {
    if (!isFree(column, row)) return null;

    const cells = [row * columns + column];
    const maxSteps = MIN_STEPS + randomInt(MAX_STEPS - MIN_STEPS);
    let turn = 0;
    let sinceTurn = 0;

    while (cells.length <= maxSteps) {
      // Never more than 45° off course, which keeps traces from curling up
      const others = shuffle([-1, 0, 1].filter((option) => option !== turn));
      const wantsTurn = sinceTurn > 2 && Math.random() < TURN_CHANCE;
      const options = wantsTurn ? [...others, turn] : [turn, ...others];

      const next = options
        .filter((option) => Math.abs(option - turn) <= 1)
        .find((option) => {
          const [dx, dy] = DIRECTIONS[(heading + option + 8) % 8];
          if (!isFree(column + dx, row + dy)) return false;
          // Don't squeeze through a diagonal another trace may be using
          return (
            dx === 0 ||
            dy === 0 ||
            isFree(column + dx, row) ||
            isFree(column, row + dy)
          );
        });
      if (next === undefined) break;

      sinceTurn = next === turn ? sinceTurn + 1 : 0;
      turn = next;
      const [dx, dy] = DIRECTIONS[(heading + turn + 8) % 8];
      column += dx;
      row += dy;
      cells.push(row * columns + column);
    }
    if (cells.length <= MIN_STEPS) return null;
    return addTrace(cells);
  };

  // Routes to the closest of the target cells within 45° of the heading
  const routeToTarget = (
    column: number,
    row: number,
    heading: number,
    targets: Set<number>,
  ) => {
    if (!isFree(column, row)) return null;

    interface Step {
      column: number;
      row: number;
      turn: number;
      previous: Step | null;
    }
    // Dijkstra, with the steps to visit grouped by their cost
    const queue: Step[][] = [[{ column, row, turn: 0, previous: null }]];
    const visited = new Set<number>();

    for (let cost = 0; cost <= MAX_JOIN_COST; cost++) {
      for (const step of queue[cost] ?? []) {
        const cell = step.row * columns + step.column;
        const key = cell * 3 + step.turn + 1;
        if (visited.has(key)) continue;
        visited.add(key);

        if (targets.has(cell)) {
          const cells: number[] = [];
          for (let at: Step | null = step; at; at = at.previous)
            cells.unshift(at.row * columns + at.column);
          return addTrace(cells);
        }

        for (const turn of [-1, 0, 1]) {
          if (Math.abs(turn - step.turn) > 1) continue;
          const [dx, dy] = DIRECTIONS[(heading + turn + 8) % 8];
          const nextColumn = step.column + dx;
          const nextRow = step.row + dy;
          const isInside = nextColumn >= 0 && nextColumn < columns;
          if (
            !isFree(nextColumn, nextRow) &&
            !(isInside && targets.has(nextRow * columns + nextColumn))
          )
            continue;
          // Don't squeeze through a diagonal another trace may be using
          if (
            dx !== 0 &&
            dy !== 0 &&
            !isFree(nextColumn, step.row) &&
            !isFree(step.column, nextRow)
          )
            continue;

          const nextCost = cost + 1 + (turn === step.turn ? 0 : JOIN_TURN_COST);
          (queue[nextCost] ??= []).push({
            column: nextColumn,
            row: nextRow,
            turn,
            previous: step,
          });
        }
      }
    }
    return null;
  };

  const addTrace = (cells: number[]) => {
    const points = cells.map((cell): [number, number] => [
      ((cell % columns) + 0.5) * GRID_SIZE,
      (Math.floor(cell / columns) + 0.5) * GRID_SIZE,
    ]);
    const path = new Path2D();
    let length = 0;
    points.forEach(([x, y], i) => {
      if (i === 0) {
        path.moveTo(x, y);
      } else {
        path.lineTo(x, y);
        length += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
      }
    });

    for (const cell of cells) used[cell]++;
    const trace: Trace = {
      cells,
      points,
      path,
      length,
      color: [MAIN_COLOR, MAIN_COLOR, ...ACCENT_COLORS][randomInt(4)],
      age: 0,
      life: randomBetween(MIN_LIFE, MAX_LIFE),
      pulses: [],
      untilPulse: randomBetween(1, 8),
      highlight: 0,
    };
    traces.push(trace);
    return trace;
  };

  const fadeOut = (trace: Trace) => {
    trace.life = Math.min(trace.life, trace.age + FADE_DURATION);
  };

  const routeSomewhere = () =>
    route(randomInt(columns), randomInt(rows), randomInt(8));

  const getTarget = () => (columns * rows) / POINTS_PER_TRACE;

  return {
    resize: (width, height) => {
      columns = Math.ceil(width / GRID_SIZE);
      rows = Math.ceil(height / GRID_SIZE);
      used = new Uint8Array(columns * rows);
      traces = [];

      for (let i = 0; i < 4000 && traces.length < getTarget(); i++) {
        const trace = routeSomewhere();
        if (!trace) continue;
        // Finished, and some way through its life
        trace.age = randomBetween(
          trace.length / ROUTE_SPEED,
          trace.life - FADE_DURATION,
        );
        if (Math.random() < 0.3)
          trace.pulses.push(Math.random() * trace.length);
      }
    },

    step: (delta, _time, pointer) => {
      untilRoute -= delta;
      if (untilRoute <= 0) {
        untilRoute = ROUTE_INTERVAL;
        // Most attempts fail on a full board
        for (let i = 0; i < 10 && traces.length < getTarget(); i++) {
          if (routeSomewhere()) break;
        }
      }

      for (const trace of traces) {
        trace.age += delta;
        const isRouted = trace.age * ROUTE_SPEED >= trace.length;

        const isNear =
          pointer.strength > 0.1 &&
          trace.points.some(
            ([x, y]) =>
              Math.hypot(x - pointer.x, y - pointer.y) < POINTER_RADIUS,
          );
        trace.highlight += ((isNear ? 1 : 0) - trace.highlight) * 0.15;
        // Nearby traces don't wait long for their next pulse
        if (isNear) trace.untilPulse = Math.min(trace.untilPulse, 0.6);

        trace.untilPulse -= delta;
        if (trace.untilPulse <= 0 && isRouted) {
          trace.untilPulse = randomBetween(4, 12);
          trace.pulses.push(0);
        }
        trace.pulses = trace.pulses
          .map((position) => position + PULSE_SPEED * delta)
          .filter((position) => position < trace.length + PULSE_LENGTH);
      }

      traces = traces.filter((trace) => {
        if (trace.age < trace.life) return true;
        for (const cell of trace.cells) used[cell]--;
        return false;
      });
    },

    draw: (ctx) => {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'butt';

      for (const trace of traces) {
        const { path, points, length, color, age, life, pulses } = trace;
        const remaining = Math.max(
          0,
          Math.min(1, (life - age) / FADE_DURATION),
        );
        // Eases in and out
        const fade = remaining * remaining * (3 - 2 * remaining);
        const routed = Math.min(length, age * ROUTE_SPEED);
        ctx.strokeStyle = color;

        // One dash as long as the part that is routed so far
        ctx.lineWidth = adjustable.traceWidth;
        ctx.globalAlpha =
          (adjustable.traceOpacity +
            trace.highlight * adjustable.highlightOpacity) *
          fade;
        ctx.setLineDash([routed, length + 1]);
        ctx.lineDashOffset = 0;
        ctx.stroke(path);

        ctx.lineWidth = adjustable.pulseWidth;
        ctx.globalAlpha = adjustable.pulseOpacity * fade;
        for (const position of pulses) {
          const tail = Math.max(0, position - PULSE_LENGTH);
          const head = Math.min(length, position);
          if (head <= tail) continue;
          ctx.setLineDash([head - tail, length + PULSE_LENGTH]);
          ctx.lineDashOffset = -tail;
          ctx.stroke(path);
        }

        ctx.setLineDash([]);
        ctx.lineWidth = adjustable.traceWidth;
        const vias =
          routed >= length
            ? [points[0], points[points.length - 1]]
            : [points[0]];
        for (const [x, y] of vias) {
          ctx.beginPath();
          ctx.arc(x, y, VIA_RADIUS, 0, Math.PI * 2);
          // The hole hides the end of the trace
          ctx.globalAlpha = fade;
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.globalAlpha =
            (adjustable.ringOpacity +
              trace.highlight * adjustable.highlightOpacity) *
            fade;
          ctx.stroke();
        }
      }
    },

    click: (x, y) => {
      const column = Math.floor(x / GRID_SIZE);
      const row = Math.floor(y / GRID_SIZE);

      // Clear what is in the way
      const inWay = traces.filter(({ cells }) =>
        cells.some(
          (cell) =>
            Math.abs((cell % columns) - column) <= CLEAR_STEPS &&
            Math.abs(Math.floor(cell / columns) - row) <= CLEAR_STEPS,
        ),
      );
      for (const trace of inWay) {
        for (const cell of trace.cells) used[cell]--;
        trace.cells = [];
        fadeOut(trace);
      }
      const countBefore = traces.length;

      // Finished and not fading out yet
      const settled = traces.filter(
        ({ cells, age, life, length }) =>
          cells.length > 0 &&
          age * ROUTE_SPEED >= length &&
          age < life - FADE_DURATION,
      );
      const getRings = ({ cells }: Trace) => [
        cells[0],
        cells[cells.length - 1],
      ];
      const targets = new Set(settled.flatMap(getRings));

      // Route a trace in every direction. The ones that join a ring go first, so
      // the others don't block their way
      const pulseWhenRouted = (trace: Trace) => {
        trace.untilPulse = trace.length / ROUTE_SPEED + 0.2;
      };
      const unjoined = shuffle([...DIRECTIONS.keys()]).filter((heading) => {
        const [dx, dy] = DIRECTIONS[heading];
        const trace = routeToTarget(column + dx, row + dy, heading, targets);
        if (!trace) return true;
        // One new trace per ring
        targets.delete(trace.cells[trace.cells.length - 1]);
        pulseWhenRouted(trace);
        return false;
      });
      for (const heading of unjoined) {
        const [dx, dy] = DIRECTIONS[heading];
        const trace = route(column + dx, row + dy, heading);
        if (trace) pulseWhenRouted(trace);
      }

      // Fade out the oldest traces to make up for the new ones, but keep those
      // that were just joined
      const excess = Math.max(0, traces.length - countBefore - inWay.length);
      settled
        .filter((trace) => getRings(trace).every((cell) => targets.has(cell)))
        .sort((a, b) => b.age - a.age)
        .slice(0, excess)
        .forEach(fadeOut);
    },
  };
};

export default createBackground(createScene);
