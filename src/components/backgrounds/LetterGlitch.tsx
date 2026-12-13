// Remount on every edit: in Strict Mode, hot reloading doesn't re-run effects, so
// the old animation would keep running
// @refresh reset
import { useEffect, useRef } from 'react';

import { randomInt, shuffle } from '@/components/backgrounds/random';

// How prominent the background is. Page text sits directly on top of it, so keep
// these low
const adjustable = {
  // Opacity of the letters
  letterOpacity: 0.09,
  // Opacity of a flashing letter at its brightest
  flashOpacity: 0.6,
  // Share of the letters written in leet speak; higher is harder to read
  leetShare: 0.3,
  // Fewest and most symbols and numbers between two words
  minFiller: 3,
  maxFiller: 7,
  // Share of the letters that change every second; lower is slower
  changesPerSecond: 0.1,
  // New flashes every second, for every 1000 letters on screen
  flashesPerSecond: 6,
  // How long a flash takes to light up and fade, in seconds
  flashDuration: 0.3,
  // Opacity of a highlighted word at its brightest
  highlightOpacity: 0.5,
  // Words highlighted every second, for every 1000 letters on screen
  highlightsPerSecond: 0.05,
  // How long a word stays highlighted, fades included, in seconds
  highlightDuration: 0.5,
  // Words swapped for another every second, for every 1000 letters on screen
  swapsPerSecond: 0.5,
  // How long a word scrambles while it is being swapped, in seconds
  swapDuration: 0.5,
};

// What the site is about: FAIR data, open science, and the software, hardware and
// games on its pages. Uppercase, as LEET only covers those
const WORDS = [
  // Research
  'FINDABLE',
  'ACCESSIBLE',
  'INTEROPERABLE',
  'REUSABLE',
  'FAIR',
  'OPEN',
  'SCIENCE',
  'RESEARCH',
  'DATA',
  'DATASET',
  'METADATA',
  'BIOMEDICAL',
  'CITATION',
  'PUBLICATION',
  'REPOSITORY',
  'ONTOLOGY',
  'REPRODUCIBLE',
  'SCHOLAR',
  'ORCID',
  'FAIRHUB',
  'FAIRSHARE',
  'SODA',
  'SPARC',
  'SPARCLINK',
  // Software
  'SOFTWARE',
  'ENGINEER',
  'DEVELOPER',
  'CODE',
  'COMMIT',
  'MERGE',
  'DEPLOY',
  'DEBUG',
  'TERMINAL',
  'DATABASE',
  'TYPESCRIPT',
  'PYTHON',
  'REACT',
  'NUXT',
  'FLASK',
  'ELECTRON',
  'TAILWIND',
  'POSTGRES',
  'PRISMA',
  // Hardware
  'HARDWARE',
  'DESKTOP',
  'KEYBOARD',
  'SILICON',
  'STORAGE',
  'MEMORY',
  'SERVER',
  'MODEL',
  // Games
  'GAMES',
  'PUZZLE',
  'DRIFTWORD',
  'COLORIZE',
];

// Characters that can stand in for a letter. Letters without a lookalike keep
// their normal form
const LEET: Record<string, string[]> = {
  A: ['4', '@'],
  B: ['8'],
  C: ['(', '<'],
  D: [')'],
  E: ['3'],
  G: ['6', '9'],
  H: ['#'],
  I: ['1', '!'],
  L: ['1', '|'],
  O: ['0'],
  S: ['5', '$'],
  T: ['7', '+'],
  Z: ['2'],
};

// Symbols and numbers that fill the gaps between words
const FILLER = '0123456789!@#$&*()-_+=/[]{};:<>,';
// Marks a cell in a gap, which can show any filler character
const GAP = ' ';

const FRAME_INTERVAL = 1000 / 30;
// Share of a flash spent lighting up; the rest is the fade
const FLASH_RISE = 0.2;
// Share of a highlight spent fading in, and again fading out
const HIGHLIGHT_FADE = 0.25;

type PlacedWord = {
  // Index of its first letter in the grid
  start: number;
  word: string;
  // Cells it can use: the word and the gap after it
  space: number;
  // Seconds since it was highlighted, or null
  highlight: number | null;
};

const LetterGlitch = ({
  glitchColors = ['#2b4539', '#61dca3', '#61b3dc'],
  centerVignette = false,
  outerVignette = true,
}: {
  glitchColors: string[];
  centerVignette: boolean;
  outerVignette: boolean;
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  const letters = useRef<
    {
      // The letter as spelled in its word, or GAP between words
      letter: string;
      // What is drawn right now: the letter, a leet lookalike or some filler
      char: string;
      color: string;
      // Seconds since it started flashing, or null
      flash: number | null;
      // How highlighted its word is, from 0 to 1
      glow: number;
      // Seconds of scrambling left, while its word is being swapped
      scramble: number;
    }[]
  >([]);
  // The words that are completely on screen
  const words = useRef<PlacedWord[]>([]);

  const grid = useRef({ columns: 0, rows: 0 });
  const context = useRef<CanvasRenderingContext2D | null>(null);
  const lastFrame = useRef(0);
  // What is due to happen; whole ones are carried out each frame
  const due = useRef({ changes: 0, flashes: 0, highlights: 0, swaps: 0 });

  const fontSize = 20;
  const charWidth = 15;
  const charHeight = 25;

  const disguise = (letter: string) => {
    if (letter === GAP) return FILLER[randomInt(FILLER.length)];

    const lookalikes = LEET[letter];
    if (!lookalikes || Math.random() >= adjustable.leetShare) return letter;
    return lookalikes[randomInt(lookalikes.length)];
  };

  // Fill the grid with words, a gap of varying length after each. Every row
  // starts partway into a word and runs off the right edge, so the words don't
  // line up
  const writeWords = (columns: number, rows: number) => {
    const { minFiller, maxFiller } = adjustable;
    let deck: string[] = [];
    let text = '';
    const placed: PlacedWord[] = [];

    for (let row = 0; row < rows; row++) {
      let line = '';
      let cutOff = 0;
      while (line.length - cutOff < columns) {
        // Use every word once before any comes back
        if (deck.length === 0) deck = shuffle(WORDS);
        const word = deck.pop() as string;
        const gap = minFiller + randomInt(maxFiller - minFiller + 1);
        if (line === '') cutOff = randomInt(word.length + gap);

        const column = line.length - cutOff;
        // Words cut off by an edge stay as they are
        if (column >= 0 && column + word.length <= columns) {
          placed.push({
            start: row * columns + column,
            word,
            space: Math.min(word.length + gap, columns - column),
            highlight: null,
          });
        }
        line += word + GAP.repeat(gap);
      }
      text += line.slice(cutOff, cutOff + columns);
    }

    return { text, placed };
  };

  const getRandomColor = () => {
    return glitchColors[Math.floor(Math.random() * glitchColors.length)];
  };

  const hexToRgb = (hex: string) => {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    hex = hex.replace(shorthandRegex, (m, r, g, b) => {
      return r + r + g + g + b + b;
    });

    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : null;
  };

  const calculateGrid = (width: number, height: number) => {
    const columns = Math.ceil(width / charWidth);
    const rows = Math.ceil(height / charHeight);
    return { columns, rows };
  };

  const initializeLetters = (columns: number, rows: number) => {
    grid.current = { columns, rows };

    const { text, placed } = writeWords(columns, rows);
    words.current = placed;
    letters.current = Array.from(text, (letter) => ({
      letter,
      char: disguise(letter),
      color: getRandomColor(),
      flash: null,
      glow: 0,
      scramble: 0,
    }));
  };

  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    // The background is fixed to the viewport, so size the canvas to the
    // window rather than the page (which keeps growing as images load).
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    if (context.current) {
      context.current.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const { columns, rows } = calculateGrid(width, height);
    initializeLetters(columns, rows);
    drawLetters();
  };

  const drawLetter = (index: number) => {
    const ctx = context.current;
    const letter = letters.current[index];
    const rgb = hexToRgb(letter.color);
    if (!ctx || !rgb) return;

    const x = (index % grid.current.columns) * charWidth;
    const y = Math.floor(index / grid.current.columns) * charHeight;

    // 0 for a normal letter, 1 at the brightest point of a flash
    let brightness = 0;
    if (letter.flash !== null) {
      const progress = letter.flash / adjustable.flashDuration;
      brightness = Math.max(
        0,
        Math.min(progress / FLASH_RISE, (1 - progress) / (1 - FLASH_RISE)),
      );
    }
    const opacity =
      adjustable.letterOpacity +
      Math.max(
        (adjustable.flashOpacity - adjustable.letterOpacity) * brightness,
        (adjustable.highlightOpacity - adjustable.letterOpacity) * letter.glow,
      );

    // The cell, rounded to whole screen pixels. At zoom levels like 110% its
    // edges would otherwise fall between pixels and never clear completely
    const scale = ctx.getTransform().a;
    const snap = (value: number) => Math.round(value * scale) / scale;
    const left = snap(x);
    const top = snap(y);
    const cellWidth = snap(x + charWidth) - left;
    const cellHeight = snap(y + charHeight) - top;

    ctx.save();
    // Keep tall characters like brackets inside their cell, or redrawing would
    // leave bits of them behind in the cells around it
    ctx.beginPath();
    ctx.rect(left, top, cellWidth, cellHeight);
    ctx.clip();
    ctx.clearRect(left, top, cellWidth, cellHeight);
    ctx.fillStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},${opacity})`;
    ctx.fillText(letter.char, x, y + 2);
    ctx.restore();
  };

  const drawLetters = () => {
    const ctx = context.current;
    if (!ctx) return;

    // Resizing the canvas resets these
    ctx.font = `${fontSize}px monospace`;
    ctx.textBaseline = 'top';
    letters.current.forEach((_, index) => drawLetter(index));
  };

  const highlightWord = (placed: PlacedWord) => {
    const { start, word, highlight } = placed;
    if (highlight !== null || letters.current[start].scramble > 0) return;
    placed.highlight = 0;
    // One color, so it reads as a whole
    const color = getRandomColor();
    for (let i = start; i < start + word.length; i++) {
      letters.current[i].color = color;
    }
  };

  const updateHighlight = (placed: PlacedWord, delta: number) => {
    if (placed.highlight === null) return;
    placed.highlight += delta;
    const progress = placed.highlight / adjustable.highlightDuration;
    const glow = Math.max(
      0,
      Math.min(1, progress / HIGHLIGHT_FADE, (1 - progress) / HIGHLIGHT_FADE),
    );
    if (progress >= 1) placed.highlight = null;

    for (let i = placed.start; i < placed.start + placed.word.length; i++) {
      letters.current[i].glow = glow;
      drawLetter(i);
    }
  };

  // Put another word in the same space, so the rest of the row stays put
  const swapWord = (placed: PlacedWord) => {
    const { start, word, space, highlight } = placed;
    if (highlight !== null || letters.current[start].scramble > 0) return;

    const options = WORDS.filter((option) => {
      const gap = space - option.length;
      return (
        option !== word &&
        (option.length === word.length ||
          (gap >= adjustable.minFiller && gap <= adjustable.maxFiller))
      );
    });
    if (options.length === 0) return;

    placed.word = options[randomInt(options.length)];
    const text = placed.word.padEnd(space, GAP);
    for (let i = 0; i < space; i++) {
      const letter = letters.current[start + i];
      letter.letter = text[i];
      letter.scramble = adjustable.swapDuration;
    }
  };

  // Advance by `delta` seconds, redrawing only the letters that look different
  const updateLetters = (delta: number) => {
    const { length } = letters.current;
    if (length === 0) return;

    letters.current.forEach((letter, index) => {
      if (letter.flash === null && letter.scramble <= 0) return;
      if (letter.flash !== null) {
        letter.flash += delta;
        if (letter.flash >= adjustable.flashDuration) letter.flash = null;
      }
      if (letter.scramble > 0) {
        letter.scramble -= delta;
        // Random characters until the new word settles
        letter.char = disguise(letter.scramble > 0 ? GAP : letter.letter);
      }
      drawLetter(index);
    });
    words.current.forEach((placed) => updateHighlight(placed, delta));

    due.current.changes += length * adjustable.changesPerSecond * delta;
    for (; due.current.changes >= 1; due.current.changes--) {
      const index = Math.floor(Math.random() * length);
      const letter = letters.current[index];
      // Let a flash, highlight or swap finish first
      if (letter.flash !== null || letter.glow > 0 || letter.scramble > 0) {
        continue;
      }
      letter.char = disguise(letter.letter);
      letter.color = getRandomColor();
      drawLetter(index);
    }

    due.current.flashes +=
      (length / 1000) * adjustable.flashesPerSecond * delta;
    for (; due.current.flashes >= 1; due.current.flashes--) {
      const letter = letters.current[Math.floor(Math.random() * length)];
      letter.flash ??= 0;
    }

    // Nothing to highlight or swap on a screen too narrow for whole words
    const { length: wordCount } = words.current;
    if (wordCount === 0) return;

    due.current.highlights +=
      (length / 1000) * adjustable.highlightsPerSecond * delta;
    for (; due.current.highlights >= 1; due.current.highlights--) {
      highlightWord(words.current[randomInt(wordCount)]);
    }

    due.current.swaps += (length / 1000) * adjustable.swapsPerSecond * delta;
    for (; due.current.swaps >= 1; due.current.swaps--) {
      swapWord(words.current[randomInt(wordCount)]);
    }
  };

  const animate = (now: number) => {
    animationRef.current = requestAnimationFrame(animate);
    // The small allowance stops 60Hz screens from missing every other slot
    if (now - lastFrame.current < FRAME_INTERVAL - 2) return;

    // Capped, so nothing jumps after the tab was in the background
    const delta = Math.min(0.1, (now - lastFrame.current) / 1000);
    lastFrame.current = now;
    updateLetters(delta);
  };

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    context.current = canvas.getContext('2d');

    // Respect reduced motion: draw one static frame and skip the glitching.
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    resizeCanvas();
    if (!reducedMotion) animationRef.current = requestAnimationFrame(animate);

    let resizeTimeout: NodeJS.Timeout | undefined;

    const stop = () => cancelAnimationFrame(animationRef.current as number);

    const handleResize = () => {
      clearTimeout(resizeTimeout);

      resizeTimeout = setTimeout(() => {
        stop();
        resizeCanvas();
        if (!reducedMotion) {
          animationRef.current = requestAnimationFrame(animate);
        }
      }, 100);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(resizeTimeout);
      stop();

      window.removeEventListener('resize', handleResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 w-full h-full bg-white overflow-hidden -z-10"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block w-full h-full -z-10"
      />

      {outerVignette && (
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none bg-[radial-gradient(circle,rgba(0,0,0,0)_60%,rgba(0,0,0,1)_100%)]"></div>
      )}
      {centerVignette && (
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none bg-[radial-gradient(circle,rgba(0,0,0,0.8)_0%,rgba(0,0,0,0)_60%)]"></div>
      )}
    </div>
  );
};

export default LetterGlitch;
