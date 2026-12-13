import * as React from 'react';
import { BrowserView } from 'react-device-detect';

import Background from '@/components/backgrounds';
import Header from '@/components/layout/Header';
import Neko from '@/components/layout/Neko';
import Snow from '@/components/Snow';

export default function Layout({ children }: { children: React.ReactNode }) {
  // Put Header or Footer Here
  return (
    <div className="relative h-full">
      <a
        href="#content"
        className="sr-only z-50 rounded-sm bg-white px-4 py-2 font-semibold text-orange-700 focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
      >
        Skip to content
      </a>

      <Background />

      <Snow />

      <Header />

      <div id="content" tabIndex={-1} className="outline-none">
        {children}
      </div>

      <BrowserView>
        <Neko />
      </BrowserView>
    </div>
  );
}
