import { Neko as NekoClass } from 'neko-ts';
import { useEffect, useRef, useState } from 'react';

export default function Neko() {
  const neko = useRef<NekoClass | undefined>(undefined);
  const [isPlaying, setIsPlaying] = useState(false);

  const toggleNeko = () => {
    if (isPlaying) {
      // eslint-disable-next-line no-console
      console.log('neko going mimis');
      neko.current?.sleep();
    } else {
      // eslint-disable-next-line no-console
      console.log('neko waking up');
      neko.current?.wake();
    }

    setIsPlaying(!isPlaying);
  };

  useEffect(() => {
    if (!neko.current) {
      neko.current = new NekoClass({
        origin: {
          x: window.innerWidth - 90,
          y: window.innerHeight - 90,
        },
      });
    }

    neko.current?.sleep();
  }, [neko]);

  return (
    <div className="relative neko-container sm:block">
      <div className="fixed bottom-5 right-5 neko-box">
        <button
          type="button"
          className="inline-flex items-center justify-center whitespace-nowrap rounded-sm border border-slate-300 bg-white px-4 py-2 text-base font-medium leading-6 text-slate-700 shadow-xs motion-safe:transition-colors hover:bg-orange-50"
          onClick={toggleNeko}
          data-umami-event="Neko"
        >
          {isPlaying ? "I'm done!" : "Let's play!"}
        </button>
      </div>
    </div>
  );
}
