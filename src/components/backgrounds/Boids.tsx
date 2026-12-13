import {
  ACCENT_COLORS,
  createBackground,
  MAIN_COLOR,
  type Pointer,
  type Scene,
} from '@/components/backgrounds/createBackground';
import { randomBetween } from '@/components/backgrounds/random';

// How prominent the background is. Page text sits directly on top of it, so keep
// these low
const adjustable = {
  // Opacity of the boids
  boidOpacity: 0.2,
  // Length of a boid in px
  length: 11,
  // Half the width of a boid in px
  halfWidth: 4,
};

// A flock of small paper darts. Each one only looks at its neighbours: keep
// some distance, head the same way and stay close. They steer around the
// pointer and scatter from clicks

// Viewport area per boid in px²
const AREA_PER_BOID = 7500;
const MAX_BOIDS = 220;

// Distances in px
const VIEW_RADIUS = 75;
const PERSONAL_SPACE = 26;
const POINTER_RADIUS = 130;
const SCATTER_RADIUS = 320;
// How far boids fly out of view before they come back on the other side
const MARGIN = 20;

// px per second
const MIN_SPEED = 45;
const MAX_SPEED = 85;
const PANIC_SPEED = 320;

// Steering strengths
const SEPARATION = 420;
const ALIGNMENT = 1.4;
const COHESION = 0.55;
const AVOIDANCE = 650;

// Seconds it takes to calm down after a click
const PANIC_DURATION = 1.2;

interface Boid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  panic: number;
}

const COLORS = [MAIN_COLOR, ...ACCENT_COLORS];
const NO_POINTER: Pointer = { x: 0, y: 0, strength: 0 };

const createScene = (): Scene => {
  let width = 0;
  let height = 0;
  let boids: Boid[] = [];

  const createBoid = (index: number): Boid => {
    const angle = Math.random() * Math.PI * 2;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * MIN_SPEED,
      vy: Math.sin(angle) * MIN_SPEED,
      // Mostly slate, with some of each accent
      color: [0, 1, 0, 2, 0][index % 5],
      panic: 0,
    };
  };

  const step = (delta: number, pointer: Pointer) => {
    const turns = boids.map((boid) => {
      let ax = 0;
      let ay = 0;
      let count = 0;
      let sumX = 0;
      let sumY = 0;
      let sumVx = 0;
      let sumVy = 0;

      for (const other of boids) {
        if (other === boid) continue;
        const dx = other.x - boid.x;
        const dy = other.y - boid.y;
        if (Math.abs(dx) > VIEW_RADIUS || Math.abs(dy) > VIEW_RADIUS) continue;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance > VIEW_RADIUS) continue;

        count++;
        sumX += dx;
        sumY += dy;
        sumVx += other.vx;
        sumVy += other.vy;
        if (distance < PERSONAL_SPACE) {
          const push =
            (SEPARATION * (1 - distance / PERSONAL_SPACE)) / distance;
          ax -= dx * push;
          ay -= dy * push;
        }
      }

      if (count > 0) {
        ax += (sumVx / count - boid.vx) * ALIGNMENT;
        ay += (sumVy / count - boid.vy) * ALIGNMENT;
        ax += (sumX / count) * COHESION;
        ay += (sumY / count) * COHESION;
      }

      const dx = boid.x - pointer.x;
      const dy = boid.y - pointer.y;
      const distance = Math.hypot(dx, dy) || 1;
      if (pointer.strength > 0.01 && distance < POINTER_RADIUS) {
        const push =
          (AVOIDANCE * pointer.strength * (1 - distance / POINTER_RADIUS)) /
          distance;
        ax += dx * push;
        ay += dy * push;
      }

      // A little restlessness, so the flock never settles into one direction
      ax += randomBetween(-60, 60);
      ay += randomBetween(-60, 60);
      return [ax, ay];
    });

    boids.forEach((boid, i) => {
      boid.vx += turns[i][0] * delta;
      boid.vy += turns[i][1] * delta;
      boid.panic = Math.max(0, boid.panic - delta / PANIC_DURATION);

      const speed = Math.hypot(boid.vx, boid.vy) || 1;
      const limit = MAX_SPEED + (PANIC_SPEED - MAX_SPEED) * boid.panic;
      const wanted = Math.min(limit, Math.max(MIN_SPEED, speed));
      boid.vx *= wanted / speed;
      boid.vy *= wanted / speed;
      boid.x += boid.vx * delta;
      boid.y += boid.vy * delta;

      if (boid.x < -MARGIN) boid.x = width + MARGIN;
      else if (boid.x > width + MARGIN) boid.x = -MARGIN;
      if (boid.y < -MARGIN) boid.y = height + MARGIN;
      else if (boid.y > height + MARGIN) boid.y = -MARGIN;
    });
  };

  return {
    resize: (nextWidth, nextHeight) => {
      const isFirst = boids.length === 0;
      width = nextWidth;
      height = nextHeight;
      const count = Math.min(
        MAX_BOIDS,
        Math.round((width * height) / AREA_PER_BOID),
      );
      boids = Array.from(
        { length: count },
        (_, i) => boids[i] ?? createBoid(i),
      );

      // Let the flocks form before anyone looks
      if (isFirst) for (let i = 0; i < 150; i++) step(1 / 15, NO_POINTER);
    },

    step: (delta, _time, pointer) => step(delta, pointer),

    draw: (ctx) => {
      const paths = COLORS.map(() => new Path2D());
      for (const { x, y, vx, vy, color } of boids) {
        const speed = Math.hypot(vx, vy) || 1;
        const dx = vx / speed;
        const dy = vy / speed;
        const tailX = x - dx * adjustable.length * 0.5;
        const tailY = y - dy * adjustable.length * 0.5;
        const path = paths[color];
        path.moveTo(
          x + dx * adjustable.length * 0.5,
          y + dy * adjustable.length * 0.5,
        );
        path.lineTo(
          tailX - dy * adjustable.halfWidth,
          tailY + dx * adjustable.halfWidth,
        );
        // Notch in the tail
        path.lineTo(
          x - dx * adjustable.length * 0.25,
          y - dy * adjustable.length * 0.25,
        );
        path.lineTo(
          tailX + dy * adjustable.halfWidth,
          tailY - dx * adjustable.halfWidth,
        );
        path.closePath();
      }

      ctx.globalAlpha = adjustable.boidOpacity;
      paths.forEach((path, color) => {
        ctx.fillStyle = COLORS[color];
        ctx.fill(path);
      });
    },

    click: (x, y) => {
      for (const boid of boids) {
        const dx = boid.x - x;
        const dy = boid.y - y;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance > SCATTER_RADIUS) continue;
        const fright = 1 - distance / SCATTER_RADIUS;
        boid.panic = fright;
        boid.vx += (dx / distance) * PANIC_SPEED * fright * 1.5;
        boid.vy += (dy / distance) * PANIC_SPEED * fright * 1.5;
      }
    },
  };
};

export default createBackground(createScene);
