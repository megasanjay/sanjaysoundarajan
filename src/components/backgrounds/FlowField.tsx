import {
  ACCENT_COLORS,
  createBackground,
  MAIN_COLOR,
  type Scene,
} from '@/components/backgrounds/createBackground';
import { noise } from '@/components/backgrounds/noise';
import { randomBetween } from '@/components/backgrounds/random';

// How prominent the background is. Page text sits directly on top of it, so keep
// these low
const adjustable = {
  // Opacity of the strokes at their brightest
  strokeOpacity: 0.22,
  // Thickness of the strokes in px
  strokeWidth: 1.2,
};

// Fine strokes carried along by invisible currents, like wind on a weather map.
// The pointer stirs a whirlpool and clicks push the strokes outwards

// Viewport area per stroke in px²
const AREA_PER_STROKE = 2400;
const MAX_STROKES = 1000;

// Points kept for each stroke, and the time between them in seconds
const TRAIL_POINTS = 18;
const POINT_INTERVAL = 0.1;

// Size of the currents in px; larger is calmer
const CURRENT_SIZE = 420;
// How quickly the currents change shape, in noise units per second
const DRIFT_SPEED = 0.03;
// px per second
const SPEED = 46;

// Strokes are drawn in batches of similar opacity, which is far cheaper than
// stroking each piece by itself
const OPACITY_LEVELS = 6;

const POINTER_RADIUS = 150;
const POINTER_SPEED = 130;

const PUSH_SPEED = 380; // of the ring, in px per second
const PUSH_DURATION = 1.4; // seconds
const PUSH_WIDTH = 100;
const PUSH_STRENGTH = 150; // px per second

interface Stroke {
  // x, y pairs, newest first
  trail: Float32Array;
  points: number;
  color: number;
  age: number;
  life: number;
}

const COLORS = [MAIN_COLOR, ...ACCENT_COLORS];

const createScene = (): Scene => {
  let width = 0;
  let height = 0;
  let strokes: Stroke[] = [];
  let untilPoint = 0;
  let pushes: { x: number; y: number; age: number }[] = [];

  const reset = (stroke: Stroke) => {
    const x = Math.random() * width;
    const y = Math.random() * height;
    stroke.trail[0] = x;
    stroke.trail[1] = y;
    stroke.points = 1;
    stroke.age = 0;
    stroke.life = randomBetween(4, 10);
    // Streams of one colour rather than confetti
    const tint = noise(x / 500 + 5, y / 500 + 9, 0);
    stroke.color = tint > 0.14 ? 1 : tint < -0.14 ? 2 : 0;
  };

  const createStroke = () => {
    const stroke: Stroke = {
      trail: new Float32Array(TRAIL_POINTS * 2),
      points: 1,
      color: 0,
      age: 0,
      life: 0,
    };
    reset(stroke);
    return stroke;
  };

  const step: Scene['step'] = (delta, time, pointer) => {
    const z = time * DRIFT_SPEED;

    untilPoint -= delta;
    const addPoint = untilPoint <= 0;
    if (addPoint) untilPoint = POINT_INTERVAL;

    for (const push of pushes) push.age += delta;
    pushes = pushes.filter(({ age }) => age < PUSH_DURATION);

    for (const stroke of strokes) {
      const { trail } = stroke;
      stroke.age += delta;

      const x = trail[0];
      const y = trail[1];
      if (
        stroke.age > stroke.life ||
        x < -80 ||
        y < -80 ||
        x > width + 80 ||
        y > height + 80
      ) {
        reset(stroke);
        continue;
      }

      // Following the level lines of the noise gives currents that swirl
      // without ever bunching up
      const nx = x / CURRENT_SIZE;
      const ny = y / CURRENT_SIZE;
      const here = noise(nx, ny, z);
      const slopeX = (noise(nx + 0.01, ny, z) - here) / 0.01;
      const slopeY = (noise(nx, ny + 0.01, z) - here) / 0.01;
      let vx = slopeY * SPEED;
      let vy = -slopeX * SPEED;

      if (pointer.strength > 0.01) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const distance = Math.hypot(dx, dy) || 1;
        const spin =
          (POINTER_SPEED *
            pointer.strength *
            Math.exp(-((distance / POINTER_RADIUS) ** 2))) /
          distance;
        vx -= dy * spin;
        vy += dx * spin;
      }

      for (const push of pushes) {
        const dx = x - push.x;
        const dy = y - push.y;
        const distance = Math.hypot(dx, dy) || 1;
        const force =
          (PUSH_STRENGTH *
            (1 - push.age / PUSH_DURATION) *
            Math.exp(
              -(((distance - push.age * PUSH_SPEED) / PUSH_WIDTH) ** 2),
            )) /
          distance;
        vx += dx * force;
        vy += dy * force;
      }

      if (addPoint) {
        trail.copyWithin(2, 0, (TRAIL_POINTS - 1) * 2);
        stroke.points = Math.min(TRAIL_POINTS, stroke.points + 1);
      }
      trail[0] = x + vx * delta;
      trail[1] = y + vy * delta;
    }
  };

  return {
    step,

    resize: (nextWidth, nextHeight) => {
      const isFirst = strokes.length === 0;
      width = nextWidth;
      height = nextHeight;
      const count = Math.min(
        MAX_STROKES,
        Math.round((width * height) / AREA_PER_STROKE),
      );
      strokes = Array.from(
        { length: count },
        (_, i) => strokes[i] ?? createStroke(),
      );

      if (isFirst) {
        // Spread out the ages, then run until the strokes have their length
        for (const stroke of strokes) stroke.life = randomBetween(3, 12);
        for (let i = 0; i < 30; i++) {
          step(0.1, 0, { x: 0, y: 0, strength: 0 });
        }
      }
    },

    draw: (ctx) => {
      const paths = COLORS.map(() =>
        Array.from({ length: OPACITY_LEVELS }, () => new Path2D()),
      );

      for (const { trail, points, color, age, life } of strokes) {
        const fade = Math.min(1, age, (life - age) / 1.5);
        let previousLevel = -1;
        for (let i = 0; i < points - 1; i++) {
          const opacity = fade * (1 - i / TRAIL_POINTS);
          const level = Math.ceil(opacity * OPACITY_LEVELS) - 1;
          if (level < 0) break;
          const path = paths[color][level];
          if (level !== previousLevel)
            path.moveTo(trail[i * 2], trail[i * 2 + 1]);
          previousLevel = level;
          path.lineTo(trail[i * 2 + 2], trail[i * 2 + 3]);
        }
      }

      ctx.lineWidth = adjustable.strokeWidth;
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      paths.forEach((levels, color) => {
        ctx.strokeStyle = COLORS[color];
        levels.forEach((path, level) => {
          ctx.globalAlpha =
            (adjustable.strokeOpacity * (level + 1)) / OPACITY_LEVELS;
          ctx.stroke(path);
        });
      });
    },

    click: (x, y) => {
      pushes = [...pushes.slice(-2), { x, y, age: 0 }];
    },
  };
};

export default createBackground(createScene);
