import {
  ACCENT_COLORS,
  createBackground,
  MAIN_COLOR,
  type Scene,
} from '@/components/backgrounds/createBackground';
import { noise } from '@/components/backgrounds/noise';

// How prominent the background is. Page text sits directly on top of it, so keep
// these low
const adjustable = {
  // Opacity of the lines
  lineOpacity: 0.16,
  // Thickness of the lines in px
  lineWidth: 1,
};

// Stacked signal traces in the style of the pulsar plot on the cover of
// "Unknown Pleasures". Bursts of activity wander across the page, the pointer
// raises a peak, and clicks send a wave through the lines

// Distances in px
const LINE_SPACING = 24;
const POINT_SPACING = 7;
const MAX_PEAK = 78;

// Size of the active areas and of the peaks inside them
const AREA_SIZE = 420;
const PEAK_SIZE = 46;
// Movement in noise units per second
const AREA_SPEED = 0.05;
const PEAK_SPEED = 0.22;

// Every so many lines, one takes an accent colour
const ACCENT_EVERY = 5;

const POINTER_RADIUS = 85;
const POINTER_HEIGHT = 60;

const WAVE_SPEED = 420; // px per second
const WAVE_DURATION = 1.8; // seconds
const WAVE_WIDTH = 45;
const WAVE_HEIGHT = 46;

const createScene = (): Scene => {
  let width = 0;
  let height = 0;
  let time = 0;
  let pointer = { x: 0, y: 0, strength: 0 };
  let waves: { x: number; y: number; age: number }[] = [];

  const getHeight = (x: number, y: number, line: number) => {
    const activity = Math.max(
      0,
      noise(x / AREA_SIZE, y / AREA_SIZE, time * AREA_SPEED) * 2 + 0.2,
    );
    // Each line has its own signal, so peaks don't line up into hills
    const level = noise(x / PEAK_SIZE, line * 7.31, time * PEAK_SPEED);
    // Squared rather than absolute, which would leave sharp notches at zero
    const signal = level * level * 3;
    let result = activity * (signal * 1.6 + 0.08) * MAX_PEAK;

    if (pointer.strength > 0.01) {
      const distance = Math.hypot(x - pointer.x, y - pointer.y);
      result +=
        POINTER_HEIGHT *
        pointer.strength *
        Math.exp(-((distance / POINTER_RADIUS) ** 2)) *
        (0.6 + signal);
    }
    for (const wave of waves) {
      const distance =
        Math.hypot(x - wave.x, y - wave.y) - wave.age * WAVE_SPEED;
      result +=
        WAVE_HEIGHT *
        (1 - wave.age / WAVE_DURATION) *
        Math.exp(-((distance / WAVE_WIDTH) ** 2));
    }
    return result;
  };

  return {
    resize: (nextWidth, nextHeight) => {
      width = nextWidth;
      height = nextHeight;
    },

    step: (delta, nextTime, nextPointer) => {
      time = nextTime;
      pointer = nextPointer;
      for (const wave of waves) wave.age += delta;
      waves = waves.filter(({ age }) => age < WAVE_DURATION);
    },

    draw: (ctx) => {
      ctx.lineWidth = adjustable.lineWidth;
      ctx.lineJoin = 'round';
      ctx.fillStyle = '#ffffff';

      // From back to front; each line hides the ones behind its peaks
      const count = Math.ceil((height + MAX_PEAK) / LINE_SPACING);
      for (let line = 0; line < count; line++) {
        const y = (line + 1) * LINE_SPACING;
        const path = new Path2D();
        path.moveTo(-POINT_SPACING, y);
        for (let x = 0; x <= width + POINT_SPACING; x += POINT_SPACING) {
          path.lineTo(x, y - getHeight(x, y, line));
        }

        // The fill closes along the baseline, the stroke leaves that open
        const area = new Path2D(path);
        area.lineTo(width + POINT_SPACING, y);
        area.closePath();
        ctx.globalAlpha = 1;
        ctx.fill(area);

        const accent =
          line % ACCENT_EVERY === 2
            ? ACCENT_COLORS[
                Math.floor(line / ACCENT_EVERY) % ACCENT_COLORS.length
              ]
            : null;
        ctx.globalAlpha = adjustable.lineOpacity;
        ctx.strokeStyle = accent ?? MAIN_COLOR;
        ctx.stroke(path);
      }
    },

    click: (x, y) => {
      waves = [...waves.slice(-2), { x, y, age: 0 }];
    },
  };
};

export default createBackground(createScene);
