// Remount on every edit: in Strict Mode, hot reloading doesn't re-run effects, so
// the old animation would keep running
// @refresh reset
import { useEffect, useRef } from 'react';

// Everything a canvas background needs besides its own drawing: sizing, the
// frame loop, pointer tracking, reduced motion and cleanup

export const MAIN_COLOR = '#64748b';
export const ACCENT_COLORS = ['#f97316', '#10b981'];

const FRAME_INTERVAL = 1000 / 30;
// Longest step in seconds, so nothing jumps after the tab was in the background
const MAX_STEP = 0.1;

export interface Pointer {
  x: number;
  y: number;
  // Eases between 0 and 1 as the pointer enters and leaves the page
  strength: number;
}

export interface Scene {
  // Called before the first draw and whenever the viewport changes size. The
  // first call should leave the scene ready to look at, because that is the
  // still picture shown for prefers-reduced-motion
  resize: (width: number, height: number) => void;
  // Advance by `delta` seconds; `time` is the total so far
  step: (delta: number, time: number, pointer: Pointer) => void;
  // Draw onto a cleared canvas, in CSS pixels
  draw: (ctx: CanvasRenderingContext2D) => void;
  click?: (x: number, y: number) => void;
}

// The scene is created on first use and kept outside the component, so it
// carries on where it was when navigating between pages
export const createBackground = (createScene: () => Scene) => {
  let savedScene: Scene | null = null;
  let sceneWidth = 0;
  let sceneHeight = 0;
  let time = 0;

  return function CanvasBackground() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;

      savedScene ??= createScene();
      const scene = savedScene;
      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      );

      let width = 0;
      let height = 0;
      let animationId = 0;
      let lastFrame = 0;
      let pointerActive = false;
      const pointer: Pointer = { x: 0, y: 0, strength: 0 };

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

        if (width !== sceneWidth || height !== sceneHeight) {
          sceneWidth = width;
          sceneHeight = height;
          scene.resize(width, height);
        }
      };

      const draw = () => {
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, width, height);
        scene.draw(ctx);
      };

      const frame = (now: number) => {
        animationId = requestAnimationFrame(frame);
        // The small allowance stops 60Hz screens from missing every other slot
        if (now - lastFrame < FRAME_INTERVAL - 2) return;
        const delta = Math.min(MAX_STEP, (now - lastFrame) / 1000);
        lastFrame = now;

        time += delta;
        pointer.strength += ((pointerActive ? 1 : 0) - pointer.strength) * 0.08;
        scene.step(delta, time, pointer);
        draw();
      };

      // Start or stop to match the reduced motion setting
      const restart = () => {
        cancelAnimationFrame(animationId);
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
        if (event.pointerType === 'touch') return;
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointerActive = true;
      };

      const handlePointerLeave = () => {
        pointerActive = false;
      };

      const handleClick = (event: MouseEvent) => {
        // Keyboard activation reports a click with no position
        if (event.detail === 0 || reducedMotion.matches) return;
        scene.click?.(event.clientX, event.clientY);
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
    }, []);

    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 overflow-hidden bg-white"
      >
        <canvas ref={canvasRef} className="block" />
      </div>
    );
  };
};
