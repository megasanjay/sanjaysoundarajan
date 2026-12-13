import { useSyncExternalStore } from 'react';

import {
  type BackgroundEntry,
  BACKGROUNDS,
} from '@/components/backgrounds/registry';

const STORAGE_KEY = 'background';

let current: BackgroundEntry | null = null;
const listeners = new Set<() => void>();

// Storage can be blocked; the choice then lasts until the next refresh
const readStoredId = () => {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const store = (background: BackgroundEntry) => {
  current = background;
  try {
    sessionStorage.setItem(STORAGE_KEY, background.id);
  } catch {
    // Kept in memory only
  }
};

// Pick a random background once per browser session, so refreshing or moving
// between pages keeps the same one
const getBackground = () => {
  if (!current) {
    const storedId = readStoredId();
    store(
      BACKGROUNDS.find(({ id }) => id === storedId) ??
        BACKGROUNDS[Math.floor(Math.random() * BACKGROUNDS.length)],
    );
  }
  return current;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

// Switch background for the rest of the session
export const setBackground = (background: BackgroundEntry) => {
  store(background);
  listeners.forEach((listener) => listener());
};

// The session's background, or null on the server and during hydration
export const useBackground = () =>
  useSyncExternalStore(subscribe, getBackground, () => null);
