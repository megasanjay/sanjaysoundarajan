import {
  ACCENT_COLORS,
  createBackground,
  MAIN_COLOR,
  type Pointer,
  type Scene,
} from '@/components/backgrounds/createBackground';
import { randomBetween, randomInt } from '@/components/backgrounds/random';

// How prominent the background is. Page text sits directly on top of it, so keep
// these low
const adjustable = {
  // Opacity of the dots
  paperOpacity: 0.2,
  // Opacity of the lines between them
  linkOpacity: 0.11,
  // Added to papers and links around the pointer
  highlightOpacity: 0.28,
  // Thickness of the lines in px
  linkWidth: 1,
  // Length in px of the arrowheads on highlighted links
  arrowSize: 6,
  // Opacity and radius in px of the dots travelling along the lines
  dotOpacity: 0.3,
  dotRadius: 1.5,
};

// A small citation network. Papers appear, cite papers close by (well-cited
// ones more often, so hubs form) and eventually retire. Pointing at a paper
// lights up everything it is linked to, with arrows towards the cited papers, and
// a click publishes a new one that quickly gathers citations

// Viewport area per paper in px²
const AREA_PER_PAPER = 17000;
const MAX_PAPERS = 100;

// Timing in seconds
const PUBLISH_INTERVAL = 3.5;
// Used while there is room to fill, such as after the window grew
const CATCH_UP_INTERVAL = 0.25;
const FOLLOW_UP_INTERVAL = 0.6;
const LINK_DURATION = 0.8;
const FADE_DURATION = 1.2;

// Links leave and reach a paper at an angle, all turned the same way, so they
// swirl around it. Two papers that turn the same way are joined by an S-curve,
// otherwise by an arc. Angles in radians
const MIN_SWIRL = 0.45;
const MAX_SWIRL = 1.25;
const SWIRL_SWAY = 0.16;
// How long the link keeps to that angle, as a share of its length
const MIN_REACH = 0.4;
const MAX_REACH = 0.75;

// Some links make a loop on the way instead
const LOOP_CHANCE = 0.1;
const LOOP_SWIRL = 0.36;
const LOOP_REACH = 1.6;

// Dots travelling along the links, in px per second
const DOT_SPEED = 28;
const LIT_DOT_SPEED = 60;
// A quiet link has a dot on it for one in this many trips
const DOT_TRIPS = 3;
// Dots following each other on a highlighted link
const LIT_DOTS = 3;

// Papers that cite a clicked one
const FOLLOW_UPS = 4;
const POINTER_RADIUS = 110;
// How much closer in px another paper has to be to take over the highlight, so it
// doesn't flicker between two papers
const POINTER_STICKINESS = 15;

// How quickly highlights and sizes ease to their new value, per second
const HIGHLIGHT_SPEED = 5;
const GROWTH_SPEED = 2.5;

// Spots to choose from when publishing; the emptiest one wins
const SPOT_CANDIDATES = 8;

// Layout forces, in px and px per second²
const REPULSION_RADIUS = 170;
const REPULSION = 300;
const LINK_LENGTH = 100;
const LINK_STIFFNESS = 1.2;
const WANDER = 14;
const DAMPING = 2.5;
const EDGE_MARGIN = 24;

interface Paper {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  citations: number;
  // Follows the number of citations
  radius: number;
  // Side its links turn to, 1 or -1
  spin: number;
  age: number;
  // Seconds since it was retired, or null while it is in print
  retired: number | null;
  // Flashes when a new citation arrives
  pulse: number;
  highlight: number;
  phase: number;
}

interface Bend {
  angle: number;
  reach: number;
}

interface Link {
  from: Paper;
  to: Paper;
  age: number;
  highlight: number;
  // Angle and reach of the curve at either end
  start: Bend;
  end: Bend;
  phase: number;
  // Progress of the travelling dots in trips, from 0 up to DOT_TRIPS
  flow: number;
}

interface Point {
  x: number;
  y: number;
}

const mix = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

// Start, two control points and end of a cubic curve
type Curve = [Point, Point, Point, Point];

// The first part of a curve, up to `t`. It ends at the point at `t`
const partOfCurve = ([a, b, c, d]: Curve, t: number): Curve => {
  const ab = mix(a, b, t);
  const bc = mix(b, c, t);
  const abc = mix(ab, bc, t);
  return [a, ab, abc, mix(abc, mix(bc, mix(c, d, t), t), t)];
};

const randomSign = () => (Math.random() < 0.5 ? -1 : 1);

const createBends = (from: Paper, to: Paper): { start: Bend; end: Bend } => {
  if (Math.random() < LOOP_CHANCE) {
    // Both ends overshoot on the same side, so the link crosses itself
    const side = randomSign();
    return {
      start: { angle: side * LOOP_SWIRL, reach: LOOP_REACH },
      end: { angle: -side * LOOP_SWIRL, reach: LOOP_REACH },
    };
  }
  const bend = (spin: number): Bend => ({
    angle: spin * randomBetween(MIN_SWIRL, MAX_SWIRL),
    reach: randomBetween(MIN_REACH, MAX_REACH),
  });
  return { start: bend(from.spin), end: bend(to.spin) };
};

const restingRadius = (citations: number) =>
  2.2 + Math.min(7, Math.sqrt(citations) * 1.5);

const drawnRadius = (paper: Paper) => paper.radius + paper.pulse * 2;

// Share of the remaining distance to cover in this step
const easing = (speed: number, delta: number) => 1 - Math.exp(-speed * delta);

const createScene = (): Scene => {
  let width = 0;
  let height = 0;
  let target = 0;
  let papers: Paper[] = [];
  let links: Link[] = [];
  let untilPublish = PUBLISH_INTERVAL;
  let followUps: { paper: Paper; delay: number }[] = [];
  let hovered: Paper | null = null;
  let now = 0;

  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

  // Pick papers to cite, favouring close and well-cited ones
  const pickReferences = (x: number, y: number, count: number) => {
    const candidates = papers
      .filter((paper) => paper.retired === null)
      .map((paper) => ({
        paper,
        weight:
          (1 + paper.citations) *
          Math.exp(-((distance(paper, { x, y }) / 130) ** 2)),
      }))
      .filter(({ weight }) => weight > 0.02);

    const picked: Paper[] = [];
    while (picked.length < count && candidates.length > 0) {
      let left =
        Math.random() * candidates.reduce((sum, { weight }) => sum + weight, 0);
      let index = candidates.findIndex(({ weight }) => (left -= weight) <= 0);
      if (index < 0) index = candidates.length - 1;
      picked.push(candidates.splice(index, 1)[0].paper);
    }
    return picked;
  };

  const publish = (x: number, y: number, mustCite?: Paper) => {
    const references = pickReferences(x, y, 1 + randomInt(3));
    if (mustCite && !references.includes(mustCite)) references.push(mustCite);

    // Papers usually stay in the field of what they cite
    const field = mustCite ?? references[0];
    const color =
      field && Math.random() < 0.8
        ? field.color
        : [MAIN_COLOR, ...ACCENT_COLORS][randomInt(3)];

    const paper: Paper = {
      x,
      y,
      vx: 0,
      vy: 0,
      color,
      citations: 0,
      radius: restingRadius(0),
      spin: randomSign(),
      age: 0,
      retired: null,
      pulse: 0,
      highlight: 0,
      phase: Math.random() * Math.PI * 2,
    };
    papers.push(paper);
    for (const to of references) {
      to.citations++;
      links.push({
        from: paper,
        to,
        age: 0,
        highlight: 0,
        ...createBends(paper, to),
        phase: Math.random() * Math.PI * 2,
        flow: Math.random() * DOT_TRIPS,
      });
    }
    return paper;
  };

  const publishNear = (paper: Paper) => {
    const angle = Math.random() * Math.PI * 2;
    const radius = randomBetween(50, 100);
    return [
      paper.x + Math.cos(angle) * radius,
      paper.y + Math.sin(angle) * radius,
    ] as const;
  };

  const distanceToNearest = (spot: Point) =>
    papers.reduce(
      (nearest, paper) => Math.min(nearest, distance(paper, spot)),
      Infinity,
    );

  // Prefer empty areas, so the network spreads over the whole page
  const publishInGap = () => {
    let best = { x: 0, y: 0 };
    let bestDistance = -1;
    for (let i = 0; i < SPOT_CANDIDATES; i++) {
      const spot = {
        x: randomBetween(EDGE_MARGIN, width - EDGE_MARGIN),
        y: randomBetween(EDGE_MARGIN, height - EDGE_MARGIN),
      };
      const nearest = distanceToNearest(spot);
      if (nearest > bestDistance) {
        best = spot;
        bestDistance = nearest;
      }
    }
    publish(best.x, best.y);
  };

  // Make room by retiring the least cited of the older papers
  const retire = () => {
    const inPrint = papers.filter((paper) => paper.retired === null);
    if (inPrint.length <= target) return;
    const oldest = inPrint.slice(0, Math.ceil(inPrint.length / 2));
    oldest.reduce((least, paper) =>
      paper.citations < least.citations ? paper : least,
    ).retired = 0;
  };

  const move = (delta: number, time: number) => {
    for (let i = 0; i < papers.length; i++) {
      const a = papers[i];
      for (let j = i + 1; j < papers.length; j++) {
        const b = papers[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const length = Math.hypot(dx, dy) || 1;
        if (length > REPULSION_RADIUS) continue;
        const push =
          (REPULSION * (1 - length / REPULSION_RADIUS) * delta) / length;
        a.vx += dx * push;
        a.vy += dy * push;
        b.vx -= dx * push;
        b.vy -= dy * push;
      }

      a.vx += Math.cos(time * 0.3 + a.phase) * WANDER * delta;
      a.vy += Math.sin(time * 0.23 + a.phase * 2) * WANDER * delta;
      // Keep everything on screen
      a.vx +=
        (Math.max(0, EDGE_MARGIN - a.x) -
          Math.max(0, a.x - width + EDGE_MARGIN)) *
        10 *
        delta;
      a.vy +=
        (Math.max(0, EDGE_MARGIN - a.y) -
          Math.max(0, a.y - height + EDGE_MARGIN)) *
        10 *
        delta;
    }

    for (const { from, to } of links) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const length = Math.hypot(dx, dy) || 1;
      const pull = ((length - LINK_LENGTH) * LINK_STIFFNESS * delta) / length;
      from.vx += dx * pull;
      from.vy += dy * pull;
      to.vx -= dx * pull;
      to.vy -= dy * pull;
    }

    const damping = Math.exp(-DAMPING * delta);
    for (const paper of papers) {
      paper.vx *= damping;
      paper.vy *= damping;
      paper.x += paper.vx * delta;
      paper.y += paper.vy * delta;
    }
  };

  const age = (delta: number) => {
    const growth = easing(GROWTH_SPEED, delta);
    for (const paper of papers) {
      paper.age += delta;
      paper.radius += (restingRadius(paper.citations) - paper.radius) * growth;
      paper.pulse *= Math.exp(-3 * delta);
      if (paper.retired !== null) paper.retired += delta;
    }
    for (const link of links) {
      const arriving = link.age < LINK_DURATION;
      link.age += delta;
      if (arriving && link.age >= LINK_DURATION) link.to.pulse = 1;
    }

    const isGone = (paper: Paper) =>
      paper.retired !== null && paper.retired > FADE_DURATION;
    if (!papers.some(isGone)) return;
    links = links.filter(({ from, to }) => {
      if (!isGone(from) && !isGone(to)) return true;
      to.citations--;
      return false;
    });
    papers = papers.filter((paper) => !isGone(paper));
    followUps = followUps.filter(({ paper }) => !isGone(paper));
  };

  const findHovered = (pointer: Pointer) => {
    if (pointer.strength <= 0.1) return null;
    let closest: Paper | null = null;
    let closestDistance = POINTER_RADIUS;
    for (const paper of papers) {
      if (paper.retired !== null) continue;
      const length =
        distance(paper, pointer) - (paper === hovered ? POINTER_STICKINESS : 0);
      if (length < closestDistance) {
        closest = paper;
        closestDistance = length;
      }
    }
    return closest;
  };

  const highlight = (delta: number) => {
    const ease = easing(HIGHLIGHT_SPEED, delta);
    const lit = new Set<Paper | null>([hovered]);
    for (const link of links) {
      const isLit = link.from === hovered || link.to === hovered;
      if (isLit) lit.add(link.from).add(link.to);
      link.highlight += ((isLit ? 1 : 0) - link.highlight) * ease;
    }
    for (const paper of papers) {
      paper.highlight += ((lit.has(paper) ? 1 : 0) - paper.highlight) * ease;
    }
  };

  const curveOf = ({ from, to, start, end, phase }: Link): Curve => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    // Steps from a paper towards the other one, turned by the angle of the bend
    const control = (paper: Paper, side: number, bend: Bend, sway: number) => {
      const angle = bend.angle + sway * SWIRL_SWAY;
      const cos = Math.cos(angle) * bend.reach * side;
      const sin = Math.sin(angle) * bend.reach * side;
      return {
        x: paper.x + dx * cos - dy * sin,
        y: paper.y + dx * sin + dy * cos,
      };
    };
    return [
      from,
      control(from, 1, start, Math.sin(now * 0.5 + phase)),
      control(to, -1, end, Math.sin(now * 0.37 + phase * 2)),
      to,
    ];
  };

  const moveDots = (delta: number) => {
    for (const link of links) {
      const [a, b, c, d] = curveOf(link);
      // Close enough to the real length of the curve
      const length =
        (distance(a, d) + distance(a, b) + distance(b, c) + distance(c, d)) / 2;
      const speed = DOT_SPEED + (LIT_DOT_SPEED - DOT_SPEED) * link.highlight;
      link.flow =
        (link.flow + (speed * delta) / Math.max(20, length)) % DOT_TRIPS;
    }
  };

  const visibility = (paper: Paper) =>
    Math.min(1, paper.age / FADE_DURATION) *
    (paper.retired === null
      ? 1
      : Math.max(0, 1 - paper.retired / FADE_DURATION));

  return {
    resize: (nextWidth, nextHeight) => {
      width = nextWidth;
      height = nextHeight;
      target = Math.min(
        MAX_PAPERS,
        Math.round((width * height) / AREA_PER_PAPER),
      );
      if (papers.length > 0) return;

      // Start with an established network
      while (papers.length < target) publishInGap();
      for (let i = 0; i < 200; i++) move(1 / 30, i / 30);
      for (const paper of papers) {
        paper.age = FADE_DURATION;
        paper.radius = restingRadius(paper.citations);
      }
      for (const link of links) link.age = LINK_DURATION;
    },

    step: (delta, time, pointer) => {
      now = time;
      untilPublish -= delta;
      if (untilPublish <= 0) {
        publishInGap();
        untilPublish =
          papers.length < target ? CATCH_UP_INTERVAL : PUBLISH_INTERVAL;
      }

      for (const followUp of followUps) {
        followUp.delay -= delta;
        if (followUp.delay <= 0) {
          publish(...publishNear(followUp.paper), followUp.paper);
        }
      }
      followUps = followUps.filter(({ delay }) => delay > 0);

      retire();
      age(delta);
      move(delta, time);

      hovered = findHovered(pointer);
      highlight(delta);
      moveDots(delta);
    },

    draw: (ctx) => {
      ctx.lineWidth = adjustable.linkWidth;
      const drawDot = (at: Point, opacity: number) => {
        ctx.globalAlpha = opacity;
        ctx.beginPath();
        ctx.arc(at.x, at.y, adjustable.dotRadius, 0, Math.PI * 2);
        ctx.fill();
      };

      for (const link of links) {
        const { from, to, highlight: lit, flow } = link;
        const curve = curveOf(link);
        const visible = Math.min(visibility(from) * 2, visibility(to), 1);
        ctx.strokeStyle = from.color;
        ctx.fillStyle = from.color;

        // Links grow from the new paper towards the one it cites
        const t = Math.min(1, link.age / LINK_DURATION);
        const grown = t * t * (3 - 2 * t);
        const [, b, c, end] = partOfCurve(curve, grown);
        ctx.globalAlpha =
          (adjustable.linkOpacity + lit * adjustable.highlightOpacity) *
          visible;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.bezierCurveTo(b.x, b.y, c.x, c.y, end.x, end.y);
        ctx.stroke();

        // A dot leads the way until the link arrives
        if (t < 1) {
          drawDot(end, adjustable.dotOpacity * visible);
          continue;
        }

        // Quiet links have a dot now and then, highlighted ones a steady stream
        for (let i = 0; i < LIT_DOTS; i++) {
          const strength = i === 0 && flow < 1 ? 1 : lit;
          if (strength < 0.02) continue;
          const along = (flow + i / LIT_DOTS) % 1;
          // Fade in and out at the ends
          const fade = Math.min(1, along * 6, (1 - along) * 6);
          drawDot(
            partOfCurve(curve, along)[3],
            (adjustable.dotOpacity + lit * adjustable.highlightOpacity) *
              strength *
              fade *
              visible,
          );
        }

        // Point at the cited paper
        const gap = drawnRadius(to) + 2;
        if (
          lit < 0.02 ||
          distance(from, to) < gap + adjustable.arrowSize + drawnRadius(from)
        ) {
          continue;
        }
        const last = curve[2];
        const length = distance(last, to) || 1;
        const ux = (to.x - last.x) / length;
        const uy = (to.y - last.y) / length;
        const tipX = to.x - ux * gap;
        const tipY = to.y - uy * gap;
        const backX = tipX - ux * adjustable.arrowSize;
        const backY = tipY - uy * adjustable.arrowSize;
        const halfWidth = adjustable.arrowSize * 0.45;
        ctx.globalAlpha =
          lit *
          (adjustable.linkOpacity + adjustable.highlightOpacity) *
          visible;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(backX - uy * halfWidth, backY + ux * halfWidth);
        ctx.lineTo(backX + uy * halfWidth, backY - ux * halfWidth);
        ctx.fill();
      }

      for (const paper of papers) {
        const visible = visibility(paper);
        ctx.beginPath();
        ctx.arc(paper.x, paper.y, drawnRadius(paper), 0, Math.PI * 2);
        // Hide the ends of the links below the translucent dot
        ctx.globalAlpha = visible;
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.globalAlpha =
          (adjustable.paperOpacity +
            paper.highlight * adjustable.highlightOpacity) *
          visible;
        ctx.fillStyle = paper.color;
        ctx.fill();
      }
    },

    click: (x, y) => {
      const paper = publish(x, y);
      for (let i = 1; i <= FOLLOW_UPS; i++) {
        followUps.push({ paper, delay: i * FOLLOW_UP_INTERVAL });
      }
    },
  };
};

export default createBackground(createScene);
