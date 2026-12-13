import { useEffect, useRef } from 'react';

// A slowly drifting topographic map drawn with letters. Each cell of a text
// grid lights up when a contour line of an invisible landscape passes through
// it, then fades, so the flicker follows the terrain instead of being random.
// The pointer raises a hill, clicks send out a ripple, and now and then a word
// surfaces from the noise

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789{}[]()<>/*+=#&;:';

// The FAIR principles, and what they are for
const WORDS = [
  'findable',
  'accessible',
  'interoperable',
  'reusable',
  'open science',
];

// Grid cell size in px
const CELL_WIDTH = 9;
const CELL_HEIGHT = 13;
const FONT_SIZE = 12;

const FRAME_INTERVAL = 1000 / 30;

// Size of the hills in px; larger is calmer
const HILL_SIZE = 380;
// How quickly the landscape changes shape, in noise units per second
const DRIFT_SPEED = 0.04;
// Contour lines per unit of height; the terrain spans roughly one unit
const CONTOUR_LEVELS = 8;
// Turns the landscape so its hills don't line up with the rows of letters
const FIELD_COS = Math.cos(0.6);
const FIELD_SIN = Math.sin(0.6);

// Opacity of a letter on a contour line. Page text sits directly on top of
// this, so keep it low
const LINE_OPACITY = 0.34;
const WORD_OPACITY = 0.6;

// Per-frame easing: letters light up quickly and leave a slow trail
const FADE_IN = 0.3;
const FADE_OUT = 0.06;

const POINTER_RADIUS = 170;
const POINTER_HEIGHT = 0.22;

const RIPPLE_SPEED = 420; // px per second
const RIPPLE_DURATION = 2.2; // seconds
const RIPPLE_WIDTH = 60;
const RIPPLE_HEIGHT = 0.12;

// Word timing in seconds
const WORD_INTERVAL = 5;
const WORD_DURATION = 5;
const WORD_LETTER_DELAY = 0.09;

const randomGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

// Lattice of fixed pseudo-random unit vectors. It is the same on every mount,
// so the landscape carries on where it was when navigating between pages
const LATTICE_SIZE = 32;
const LATTICE_MASK = LATTICE_SIZE - 1;
const GRADIENTS = (() => {
  const vectors = new Float32Array(LATTICE_SIZE ** 3 * 3);
  let seed = 20160;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  for (let i = 0; i < vectors.length; i += 3) {
    const angle = random() * Math.PI * 2;
    const z = random() * 2 - 1;
    const radius = Math.sqrt(1 - z * z);
    vectors[i] = Math.cos(angle) * radius;
    vectors[i + 1] = Math.sin(angle) * radius;
    vectors[i + 2] = z;
  }
  return vectors;
})();

const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Smooth 3D gradient (Perlin) noise, roughly between -0.7 and 0.7
const noise = (x: number, y: number, z: number) => {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const z0 = Math.floor(z);
  const fx = x - x0;
  const fy = y - y0;
  const fz = z - z0;
  const tx = smooth(fx);
  const ty = smooth(fy);

  // Contribution of one corner of the surrounding lattice cube
  const corner = (cx: number, cy: number, cz: number) => {
    const i =
      ((((z0 + cz) & LATTICE_MASK) * LATTICE_SIZE +
        ((y0 + cy) & LATTICE_MASK)) *
        LATTICE_SIZE +
        ((x0 + cx) & LATTICE_MASK)) *
      3;
    return (
      GRADIENTS[i] * (fx - cx) +
      GRADIENTS[i + 1] * (fy - cy) +
      GRADIENTS[i + 2] * (fz - cz)
    );
  };
  const layer = (cz: number) =>
    mix(
      mix(corner(0, 0, cz), corner(1, 0, cz), tx),
      mix(corner(0, 1, cz), corner(1, 1, cz), tx),
      ty,
    );

  return mix(layer(0), layer(1), smooth(fz));
};

// Whether a strip of the viewport is clear of page content. Layout containers
// don't count, only elements that show something
const isClear = (x: number, y: number, length: number) => {
  for (let offset = 0; offset <= length; offset += 20) {
    const element = document.elementFromPoint(x + offset, y);
    if (
      element?.closest(
        'p, h1, h2, h3, h4, a, button, img, svg, canvas, li, header, iframe',
      )
    ) {
      return false;
    }
  }
  return true;
};

interface Ripple {
  x: number;
  y: number;
  start: number;
}

interface Word {
  text: string;
  column: number;
  row: number;
  start: number;
}

export default function LetterTerrain({
  lineColor = '#64748b',
  accentColors = ['#f97316', '#10b981'],
}: {
  // Colour of most contour lines
  lineColor?: string;
  // Every third contour line takes one of these in turn; words use the first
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
    const font = `${FONT_SIZE}px ${getComputedStyle(canvas).fontFamily}`;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let width = 0;
    let height = 0;
    let columns = 0;
    let rows = 0;
    let heights = new Float32Array(0);
    let glow = new Float32Array(0);
    let chars: string[] = [];
    let colors: string[] = [];

    let animationId = 0;
    let lastFrame = 0;

    // `strength` eases in and out so the hill rises and sinks with the pointer
    const pointer = { x: 0, y: 0, strength: 0, active: false };
    let ripples: Ripple[] = [];
    let word: Word | null = null;
    let nextWordAt = performance.now() / 1000 + 1.5;
    let wordIndex = Math.floor(Math.random() * WORDS.length);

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

      columns = Math.ceil(width / CELL_WIDTH);
      rows = Math.ceil(height / CELL_HEIGHT);

      const total = columns * rows;
      heights = new Float32Array(total);
      glow = new Float32Array(total);
      chars = Array.from({ length: total }, randomGlyph);
      colors = Array.from({ length: total }, () => lineColor);
      word = null;
    };

    const updateHeights = (time: number) => {
      const z = time * DRIFT_SPEED;

      for (let row = 0; row < rows; row++) {
        const y = row * CELL_HEIGHT;
        for (let column = 0; column < columns; column++) {
          const x = column * CELL_WIDTH;
          const nx = (x * FIELD_COS - y * FIELD_SIN) / HILL_SIZE;
          const ny = (x * FIELD_SIN + y * FIELD_COS) / HILL_SIZE;

          let value =
            0.5 +
            noise(nx + z * 0.6, ny, z) +
            noise(nx * 2 + 5, ny * 2 + 9, z * 1.4) * 0.2;

          if (pointer.strength > 0.01) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const falloff = (dx * dx + dy * dy) / POINTER_RADIUS ** 2;
            if (falloff < 6) {
              value += POINTER_HEIGHT * pointer.strength * Math.exp(-falloff);
            }
          }

          for (const ripple of ripples) {
            const age = time - ripple.start;
            const distance =
              Math.hypot(x - ripple.x, y - ripple.y) - age * RIPPLE_SPEED;
            value +=
              RIPPLE_HEIGHT *
              (1 - age / RIPPLE_DURATION) *
              Math.exp(-((distance / RIPPLE_WIDTH) ** 2));
          }

          heights[row * columns + column] = value;
        }
      }
    };

    // Light the cells a contour line passes through. With `instant` the glow
    // jumps straight to its target, for a still frame
    const updateGlow = (instant: boolean) => {
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const i = row * columns + column;
          const level = heights[i] * CONTOUR_LEVELS;
          const nearest = Math.round(level);

          const right = heights[column + 1 < columns ? i + 1 : i - 1];
          const below = heights[row + 1 < rows ? i + columns : i - columns];
          const slope =
            CONTOUR_LEVELS *
            Math.hypot(
              (right - heights[i]) / CELL_WIDTH,
              (below - heights[i]) / CELL_HEIGHT,
            );

          // Dividing by the slope gives the distance to the line in px, which
          // keeps lines equally thin on steep and flat ground
          const distance = Math.abs(level - nearest) / Math.max(slope, 1e-5);
          const target = Math.max(0, 1 - distance / CELL_HEIGHT);

          if (target > 0.25) {
            // The line has just arrived: this is the flicker
            if (glow[i] < 0.12 || Math.random() < 0.01) {
              chars[i] = randomGlyph();
            }
            colors[i] =
              nearest % 3 === 0
                ? accents[Math.abs(nearest / 3) % accents.length]
                : lineColor;
          }

          glow[i] = instant
            ? target
            : glow[i] +
              (target - glow[i]) * (target > glow[i] ? FADE_IN : FADE_OUT);
        }
      }
    };

    const drawTerrain = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.font = font;
      ctx.textBaseline = 'top';

      for (let i = 0; i < glow.length; i++) {
        if (glow[i] < 0.04) continue;
        ctx.globalAlpha = glow[i] * LINE_OPACITY;
        ctx.fillStyle = colors[i];
        ctx.fillText(
          chars[i],
          (i % columns) * CELL_WIDTH,
          Math.floor(i / columns) * CELL_HEIGHT,
        );
      }
    };

    const updateWord = (time: number) => {
      if (word && time - word.start > WORD_DURATION) {
        word = null;
        nextWordAt = time + WORD_INTERVAL;
      }

      if (!word && time >= nextWordAt) {
        const text = WORDS[wordIndex % WORDS.length];

        // Try a few spots, and wait a moment if the page is too full
        for (let attempt = 0; attempt < 8 && !word; attempt++) {
          const column = Math.floor(
            Math.random() * Math.max(1, columns - text.length),
          );
          const row = Math.floor(Math.random() * (rows - 1));
          const clear = isClear(
            column * CELL_WIDTH,
            (row + 0.5) * CELL_HEIGHT,
            text.length * CELL_WIDTH,
          );
          if (clear) word = { text, column, row, start: time };
        }

        if (word) wordIndex += 1;
        else nextWordAt = time + 1;
      }
    };

    // Letters scramble, settle one after another, then dissolve the same way
    const drawWord = (time: number) => {
      if (!word) return;

      for (let i = 0; i < word.text.length; i++) {
        const age = time - word.start - i * WORD_LETTER_DELAY;
        const remaining =
          WORD_DURATION -
          (time - word.start) -
          (word.text.length - 1 - i) * WORD_LETTER_DELAY;
        const visibility = Math.min(1, age / 0.8, remaining / 0.8);
        if (visibility <= 0 || word.text[i] === ' ') continue;

        const x = (word.column + i) * CELL_WIDTH;
        const y = word.row * CELL_HEIGHT;
        ctx.clearRect(x, y, CELL_WIDTH, CELL_HEIGHT);
        ctx.globalAlpha = visibility * WORD_OPACITY;
        ctx.fillStyle = accents[0];
        ctx.fillText(visibility < 0.7 ? randomGlyph() : word.text[i], x, y);
      }
    };

    const drawStill = () => {
      updateHeights(performance.now() / 1000);
      updateGlow(true);
      drawTerrain();
    };

    const frame = (now: number) => {
      animationId = requestAnimationFrame(frame);
      // The small allowance stops 60Hz screens from missing every other slot
      if (now - lastFrame < FRAME_INTERVAL - 2) return;
      lastFrame = now;

      const time = now / 1000;
      pointer.strength += ((pointer.active ? 1 : 0) - pointer.strength) * 0.08;
      ripples = ripples.filter(
        (ripple) => time - ripple.start < RIPPLE_DURATION,
      );

      updateHeights(time);
      updateGlow(false);
      drawTerrain();
      updateWord(time);
      drawWord(time);
    };

    // Start or stop to match the reduced motion setting
    const restart = () => {
      cancelAnimationFrame(animationId);
      drawStill();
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
      if (event.pointerType === 'touch') return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleClick = (event: MouseEvent) => {
      // Keyboard activation reports a click with no position
      if (event.detail === 0 || reducedMotion.matches) return;
      ripples = [
        ...ripples.slice(-2),
        {
          x: event.clientX,
          y: event.clientY,
          start: performance.now() / 1000,
        },
      ];
    };

    resize();
    restart();

    // The still frame may be drawn before the web font arrives
    let cancelled = false;
    document.fonts
      .load(font)
      .then(() => {
        if (!cancelled && reducedMotion.matches) drawStill();
      })
      .catch(() => undefined);

    const root = document.documentElement;
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('click', handleClick);
    root.addEventListener('pointerleave', handlePointerLeave);
    reducedMotion.addEventListener('change', restart);

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('click', handleClick);
      root.removeEventListener('pointerleave', handlePointerLeave);
      reducedMotion.removeEventListener('change', restart);
    };
  }, [lineColor, accentKey]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden bg-white"
    >
      <canvas ref={canvasRef} className="block font-mono" />
    </div>
  );
}
