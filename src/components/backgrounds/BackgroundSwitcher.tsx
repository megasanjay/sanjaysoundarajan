import { useEffect, useRef, useState } from 'react';

import { BACKGROUNDS } from '@/components/backgrounds/registry';
import {
  setBackground,
  useBackground,
} from '@/components/backgrounds/useBackground';

// Hidden panel for trying out the backgrounds. Alt/Option + B toggles it, the
// arrow keys move between backgrounds and Escape closes it
export default function BackgroundSwitcher() {
  const background = useBackground();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLFieldSetElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Match the physical key: Option + B types "∫" on a Mac
      if (
        event.code === 'KeyB' &&
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        !event.repeat
      ) {
        event.preventDefault();
        setOpen((value) => !value);
      } else if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Move focus into the panel, and back to where it was on close
  useEffect(() => {
    if (!open) return;

    const previous = document.activeElement;
    panelRef.current?.querySelector<HTMLInputElement>('input:checked')?.focus();

    return () => {
      if (previous instanceof HTMLElement) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <fieldset
      ref={panelRef}
      className="fixed bottom-4 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg border border-slate-200 bg-white p-2 shadow-lg"
    >
      <legend className="sr-only">Background</legend>
      <div className="flex flex-wrap justify-center gap-1">
        {BACKGROUNDS.map((entry) => (
          <label
            key={entry.id}
            className="cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 has-checked:bg-orange-100 has-checked:text-orange-800 has-focus-visible:outline-2 has-focus-visible:outline-orange-600"
          >
            <input
              type="radio"
              name="background"
              className="sr-only"
              checked={entry.id === background?.id}
              onChange={() => setBackground(entry)}
            />
            {entry.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
