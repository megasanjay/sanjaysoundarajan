// Remount on every edit: in Strict Mode, hot reloading doesn't re-run effects, so
// the old animation would keep running
// @refresh reset
import { useEffect, useRef } from 'react';

import { noise } from '@/components/backgrounds/noise';

// How prominent the background is. Page text sits directly on top of it, so keep
// these low
const adjustable = {
  // Opacity of the dots
  dotOpacity: 0.13,
  // Radius of the largest dots in px
  maxRadius: 4,
};

// A halftone print of slow-moving clouds: a fixed grid of dots that swell and
// shrink as the clouds pass. Dots grow around the pointer, and clicks send a
// ring of larger dots outwards

// Distance between dots in px
const DOT_SPACING = 18;
// Dots smaller than this are left out
const MIN_RADIUS = 0.4;

const FRAME_INTERVAL = 1000 / 30;

// Size of the clouds in px; larger is calmer
const CLOUD_SIZE = 340;
// How quickly the clouds change shape, in noise units per second
const DRIFT_SPEED = 0.07;
// Size of the coloured areas in px
const COLOR_SIZE = 600;
// How far the colour noise must be from zero for a dot to take an accent
const ACCENT_THRESHOLD = 0.12;

const POINTER_RADIUS = 110;
const POINTER_STRENGTH = 0.55;

const RIPPLE_SPEED = 420; // px per second
const RIPPLE_DURATION = 2; // seconds
const RIPPLE_WIDTH = 45;
const RIPPLE_STRENGTH = 0.6;

interface Ripple {
  x: number;
  y: number;
  start: number;
}

export default function Halftone({
  dotColor = '#64748b',
  accentColors = ['#f97316', '#10b981'],
}: {
  // Colour of most dots
  dotColor?: string;
  // Colours of the two kinds of accent area
  accentColors?: [string, string];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [firstAccent, secondAccent] = accentColors;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let width = 0;
    let height = 0;
    let animationId = 0;
    let lastFrame = 0;

    // `strength` eases in and out so dots swell and shrink with the pointer
    const pointer = { x: 0, y: 0, strength: 0, active: false };
    let ripples: Ripple[] = [];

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
    };

    // Size of a dot between 0 and 1
    const getSize = (x: number, y: number, time: number) => {
      const z = time * DRIFT_SPEED;
      let size = 0.25 + noise(x / CLOUD_SIZE + z, y / CLOUD_SIZE, z) * 1.6;

      if (pointer.strength > 0.01) {
        const distance = Math.hypot(x - pointer.x, y - pointer.y);
        size +=
          POINTER_STRENGTH *
          pointer.strength *
          Math.exp(-((distance / POINTER_RADIUS) ** 2));
      }

      for (const ripple of ripples) {
        const age = time - ripple.start;
        const distance =
          Math.hypot(x - ripple.x, y - ripple.y) - age * RIPPLE_SPEED;
        size +=
          RIPPLE_STRENGTH *
          (1 - age / RIPPLE_DURATION) *
          Math.exp(-((distance / RIPPLE_WIDTH) ** 2));
      }

      return Math.min(1, Math.max(0, size));
    };

    const draw = (time: number) => {
      // One path per colour is much cheaper than filling dots one by one
      const main = new Path2D();
      const first = new Path2D();
      const second = new Path2D();

      let offset = false;
      for (
        let y = 0;
        y <= height + adjustable.maxRadius;
        y += DOT_SPACING / 2
      ) {
        // Every other row is shifted, which gives the diagonal print pattern
        for (
          let x = offset ? DOT_SPACING / 2 : 0;
          x <= width + adjustable.maxRadius;
          x += DOT_SPACING
        ) {
          const radius = getSize(x, y, time) * adjustable.maxRadius;
          if (radius < MIN_RADIUS) continue;

          const tint = noise(
            x / COLOR_SIZE + 11,
            y / COLOR_SIZE + 7,
            time * DRIFT_SPEED * 0.5,
          );
          let path = main;
          if (tint > ACCENT_THRESHOLD) path = first;
          else if (tint < -ACCENT_THRESHOLD) path = second;

          path.moveTo(x + radius, y);
          path.arc(x, y, radius, 0, Math.PI * 2);
        }
        offset = !offset;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = adjustable.dotOpacity;
      ctx.fillStyle = dotColor;
      ctx.fill(main);
      ctx.fillStyle = firstAccent;
      ctx.fill(first);
      ctx.fillStyle = secondAccent;
      ctx.fill(second);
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
      draw(time);
    };

    // Start or stop to match the reduced motion setting
    const restart = () => {
      cancelAnimationFrame(animationId);
      draw(performance.now() / 1000);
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

    const root = document.documentElement;
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('click', handleClick);
    root.addEventListener('pointerleave', handlePointerLeave);
    reducedMotion.addEventListener('change', restart);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('click', handleClick);
      root.removeEventListener('pointerleave', handlePointerLeave);
      reducedMotion.removeEventListener('change', restart);
    };
  }, [dotColor, firstAccent, secondAccent]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden bg-white"
    >
      <canvas ref={canvasRef} className="block" />
    </div>
  );
}
