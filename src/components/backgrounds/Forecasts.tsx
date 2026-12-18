import {
  ACCENT_COLORS,
  createBackground,
  MAIN_COLOR,
  type Scene,
} from '@/components/backgrounds/createBackground';
import { noise } from '@/components/backgrounds/noise';

// How prominent the background is. Page text sits directly on top of it, so keep
// this low
const adjustable = {
  // Opacity of the strongest pixels; everything else is a fraction of it
  opacity: 0.2,
};

// Low-resolution pixel art of a forecast. A jagged line of what already
// happened runs in from the left to a glowing "now", where it splits into many
// crisp paths of possible futures that spread out to fill the page. Time scrolls
// on, so the past keeps growing and the futures keep changing, with sparks
// running out along the highlighted ones. Clicks nudge what happens next towards
// the pointer, and the pointer casts a faint dithered glow

// Size of one art pixel in CSS px
const PIXEL = 4;
// The art redraws at a low frame rate, like an old screen
const TICK = 1 / 12;

// Where "now" sits, as a fraction of the width
const NOW_POSITION = 0.3;
// Art pixels of time that pass each second
const SCROLL_SPEED = 3;
// How far the outermost futures reach at the right edge, as a fraction of the
// height either side of their middle
const MAX_SPREAD = 0.46;
// How far the past wanders from the middle, as a fraction of the height
const TREND_SIZE = 0.24;
// Art pixels per noise unit along the past
const TREND_LENGTH = 70;

const STRAND_COUNT = 22;
// These strands take the accent colours, in order, and carry sparks
const ACCENT_STRANDS = [8, 14];
// How far a strand strays from its lane, as a fraction of the spread
const STRAND_WOBBLE = 0.35;
// Sparks per second along each highlighted strand
const SPARK_SPEED = 0.18;
// Distance between ticks on the time axis, in art pixels
const TICK_SPACING = 24;

const POINTER_RADIUS = 9;
const POINTER_STRENGTH = 0.45;

// Clicks pull what happens next towards the pointer, easing in and fading out
const NUDGE_EASE = 1.5; // per second
const NUDGE_FADE = 4; // seconds

// 4×4 Bayer matrix for ordered dithering
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const threshold = (x: number, y: number) =>
  (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// Packed RGBA for a little-endian Uint32Array view of ImageData
const pack = (hex: string, alpha: number) => {
  const value = parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  const a = Math.round(clamp(alpha * adjustable.opacity, 0, 1) * 255);
  return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
};

const OUTER = pack(MAIN_COLOR, 0.3);
const CORE = pack(MAIN_COLOR, 0.5);
const STRAND = pack(MAIN_COLOR, 0.45);
const PAST = pack(MAIN_COLOR, 1);
const ACCENTS = ACCENT_COLORS.map((color) => pack(color, 1));

const createScene = (): Scene => {
  const art = document.createElement('canvas');
  const artCtx = art.getContext('2d');

  let cols = 0;
  let rows = 0;
  let nowX = 0;
  let image: ImageData | null = null;
  let pixels = new Uint32Array(0);

  // Heights of the past, oldest first; the last one is "now"
  let history: number[] = [];
  // Art pixels of time so far
  let position = 0;
  let wander = 0;
  let nudge = 0;
  let nudgeTarget = 0;

  let time = 0;
  let sinceTick = 0;
  let pointer = { x: 0, y: 0, strength: 0 };

  const set = (x: number, y: number, color: number) => {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= cols || py >= rows) return;
    pixels[py * cols + px] = color;
  };

  // Draws the pixel only where the dither pattern lets `level` through
  const dither = (x: number, y: number, color: number, level: number) => {
    const px = Math.round(x);
    const py = Math.round(y);
    if (level > threshold(px, py)) set(px, py, color);
  };

  const glow = (
    cx: number,
    cy: number,
    radius: number,
    color: number,
    strength: number,
  ) => {
    for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
      for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
        const distance = Math.hypot(x - cx, y - cy) / radius;
        if (distance < 1) dither(x, y, color, (1 - distance) * strength);
      }
    }
  };

  // What happens at a moment: a slow trend, a jagged walk and any nudge
  const nextHeight = (at: number) => {
    wander = wander * 0.85 + (Math.random() - 0.5) * 2.4;
    const trend = noise(at / TREND_LENGTH, 3.1, 0.5) * 1.4 * TREND_SIZE * rows;
    return clamp(rows / 2 + trend + wander + nudge, 2, rows - 3);
  };

  const render = () => {
    if (!artCtx || !image) return;
    pixels.fill(0);

    const middle = rows / 2;
    const now = history[history.length - 1];
    const futureLength = Math.max(1, cols - nowX);
    const maxSpread = MAX_SPREAD * rows;
    // Futures drift back towards the middle the further ahead they look
    const centreAt = (ahead: number) =>
      middle + (now - middle) * Math.exp(-ahead / (futureLength * 0.6));
    const spreadAt = (ahead: number) =>
      maxSpread * Math.sqrt(ahead / futureLength);

    if (pointer.strength > 0.01) {
      glow(
        pointer.x / PIXEL,
        pointer.y / PIXEL,
        POINTER_RADIUS,
        OUTER,
        POINTER_STRENGTH * pointer.strength,
      );
    }

    // Dotted time axis with ticks that scroll past
    for (let x = 0; x < cols; x += 2) dither(x, middle, OUTER, 0.9);
    const offset = position % TICK_SPACING;
    for (let x = -offset; x < cols; x += TICK_SPACING) {
      const major =
        Math.round((position - offset + x) / TICK_SPACING) % 4 === 0;
      const size = major ? 2 : 1;
      for (let dy = -size; dy <= size; dy++) dither(x, middle + dy, CORE, 1);
    }

    // Dotted line marking "now", top to bottom
    for (let y = 0; y < rows; y += 3) dither(nowX, y, OUTER, 0.9);

    // Possible futures, each keeping roughly to its own lane of the fan. Grey
    // ones thin out into dots as they look further ahead
    for (let strand = 0; strand < STRAND_COUNT; strand++) {
      const accent = ACCENT_STRANDS.indexOf(strand);
      const color = accent >= 0 ? ACCENTS[accent] : STRAND;
      const lane = (strand / (STRAND_COUNT - 1)) * 2 - 1;
      const heightAt = (ahead: number) =>
        centreAt(ahead) +
        spreadAt(ahead) *
          (lane +
            STRAND_WOBBLE *
              noise(strand * 7.3 + 0.5, ahead / 40, time * 0.1 + strand));

      let previous = heightAt(0);
      for (let x = nowX + 1; x < cols; x++) {
        const ahead = x - nowX;
        const height = heightAt(ahead);
        const level = accent >= 0 ? 1.5 : 1.15 - (0.7 * ahead) / futureLength;
        // Fill the gap from the last column so steep paths stay joined
        const from = Math.round(Math.min(previous, height));
        const to = Math.round(Math.max(previous, height));
        for (let y = from; y <= Math.max(from, to - 1); y++) {
          dither(x, y, color, level);
        }
        dither(x, height, color, level);
        previous = height;
      }

      if (accent >= 0) {
        const progress = (time * SPARK_SPEED + accent * 0.5) % 1;
        const ahead = progress * futureLength;
        glow(nowX + ahead, heightAt(ahead), 3, color, 1 - progress * 0.5);
      }
    }

    // What already happened, with a dotted shadow
    const start = nowX - history.length + 1;
    history.forEach((height, i) => {
      const x = start + i;
      dither(x, height, PAST, 1.5);
      if ((x + Math.floor(position)) % 2 === 0) dither(x, height + 1, OUTER, 1);
    });

    glow(nowX, now, 4, ACCENTS[0], 1);
    set(nowX, now, ACCENTS[0]);

    artCtx.putImageData(image, 0, 0);
  };

  return {
    resize: (width, height) => {
      cols = Math.ceil(width / PIXEL);
      rows = Math.ceil(height / PIXEL);
      nowX = Math.round(cols * NOW_POSITION);
      art.width = cols;
      art.height = rows;
      image = artCtx?.createImageData(cols, rows) ?? null;
      pixels = image ? new Uint32Array(image.data.buffer) : new Uint32Array(0);

      // Fill in the past, so the first picture (and the still one for reduced
      // motion) is already complete
      nudge = 0;
      nudgeTarget = 0;
      wander = 0;
      history = [];
      const first = Math.floor(position) - nowX;
      for (let at = first; at <= Math.floor(position); at++) {
        history.push(nextHeight(at));
      }
      render();
    },

    step: (delta, nextTime, nextPointer) => {
      time = nextTime;
      pointer = nextPointer;

      nudge += (nudgeTarget - nudge) * Math.min(1, delta * NUDGE_EASE);
      nudgeTarget *= Math.exp(-delta / NUDGE_FADE);

      // Each whole art pixel of time adds a moment to the past
      const before = Math.floor(position);
      position += delta * SCROLL_SPEED;
      for (let at = before + 1; at <= Math.floor(position); at++) {
        history.push(nextHeight(at));
        if (history.length > nowX + 1) history.shift();
      }

      sinceTick += delta;
      if (sinceTick >= TICK) {
        sinceTick %= TICK;
        render();
      }
    },

    draw: (ctx) => {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(art, 0, 0, cols * PIXEL, rows * PIXEL);
    },

    click: (_x, y) => {
      const now = history[history.length - 1] ?? rows / 2;
      nudgeTarget = clamp(nudge + y / PIXEL - now, -rows / 2, rows / 2);
    },
  };
};

export default createBackground(createScene);
