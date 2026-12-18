import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

// Each background is its own chunk, so visitors only download the one they get
const LetterGlitch = dynamic(
  () => import('@/components/backgrounds/LetterGlitch'),
  { ssr: false },
);
const LetterTerrain = dynamic(
  () => import('@/components/backgrounds/LetterTerrain'),
  { ssr: false },
);
const Halftone = dynamic(() => import('@/components/backgrounds/Halftone'), {
  ssr: false,
});
const GameOfLife = dynamic(
  () => import('@/components/backgrounds/GameOfLife'),
  { ssr: false },
);
const CitationGraph = dynamic(
  () => import('@/components/backgrounds/CitationGraph'),
  { ssr: false },
);
const FlowField = dynamic(() => import('@/components/backgrounds/FlowField'), {
  ssr: false,
});
const Boids = dynamic(() => import('@/components/backgrounds/Boids'), {
  ssr: false,
});
const TruchetTiles = dynamic(
  () => import('@/components/backgrounds/TruchetTiles'),
  { ssr: false },
);
const CircuitTraces = dynamic(
  () => import('@/components/backgrounds/CircuitTraces'),
  { ssr: false },
);
const Ridgelines = dynamic(
  () => import('@/components/backgrounds/Ridgelines'),
  { ssr: false },
);
const Forecasts = dynamic(() => import('@/components/backgrounds/Forecasts'), {
  ssr: false,
});

export interface BackgroundEntry {
  // Saved in sessionStorage, so keep it stable
  id: string;
  // Name shown in the switcher
  label: string;
  Component: ComponentType;
}

// To add a background:
// 1. Create a component in this folder that fills the viewport behind the page
//    (`fixed inset-0 -z-10`, `aria-hidden`), stops its animation on unmount and
//    holds still for prefers-reduced-motion. createBackground() takes care of
//    all of that for anything drawn on a canvas
// 2. Import it above with dynamic() and add it to this list
// It then joins the random pick and shows up in the switcher (Alt/Option + B)
export const BACKGROUNDS: BackgroundEntry[] = [
  {
    id: 'letter-glitch',
    label: 'Letter glitch',
    Component: () => (
      <LetterGlitch
        glitchColors={['#64748b', '#f97316', '#10b981']}
        centerVignette={false}
        outerVignette={false}
      />
    ),
  },
  {
    id: 'letter-terrain',
    label: 'Letter terrain',
    Component: LetterTerrain,
  },
  {
    id: 'halftone',
    label: 'Halftone',
    Component: Halftone,
  },
  {
    id: 'game-of-life',
    label: 'Game of life',
    Component: GameOfLife,
  },
  {
    id: 'citation-graph',
    label: 'Citation graph',
    Component: CitationGraph,
  },
  {
    id: 'flow-field',
    label: 'Flow field',
    Component: FlowField,
  },
  {
    id: 'boids',
    label: 'Boids',
    Component: Boids,
  },
  {
    id: 'truchet-tiles',
    label: 'Truchet tiles',
    Component: TruchetTiles,
  },
  {
    id: 'circuit-traces',
    label: 'Circuit traces',
    Component: CircuitTraces,
  },
  {
    id: 'ridgelines',
    label: 'Ridgelines',
    Component: Ridgelines,
  },
  {
    id: 'forecasts',
    label: 'Forecasts',
    Component: Forecasts,
  },
];
