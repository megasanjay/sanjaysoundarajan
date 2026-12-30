import { AppProps } from 'next/app';
import {
  Atkinson_Hyperlegible_Mono,
  Atkinson_Hyperlegible_Next,
  Bricolage_Grotesque,
} from 'next/font/google';
import { useEffect } from 'react';

import '@/styles/globals.css';
import 'react-tippy/dist/tippy.css';

import Layout from '@/components/layout/Layout';

// Next has no metrics for the two Atkinson fonts below, so it can't generate
// size-matched fallbacks. Naming the fallbacks stops it trying and warning

// Body: Atkinson Hyperlegible was designed for low-vision readers.
const bodyFont = Atkinson_Hyperlegible_Next({
  subsets: ['latin'],
  display: 'swap',
  variable: '--nf-body',
  fallback: ['ui-sans-serif', 'system-ui', 'sans-serif'],
});

// Headings: a characterful grotesque with optical sizing.
const displayFont = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz'],
  display: 'swap',
  variable: '--nf-display',
});

const monoFont = Atkinson_Hyperlegible_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--nf-mono',
  fallback: ['ui-monospace', 'SFMono-Regular', 'monospace'],
});

// Extend Window interface to include our custom property
declare global {
  interface Window {
    __CONSOLE_LOGGED__?: boolean;
  }
}

function MyApp({ Component, pageProps }: AppProps) {
  useEffect(() => {
    // Only log once, even in development mode
    if (typeof window !== 'undefined' && !window.__CONSOLE_LOGGED__) {
      window.__CONSOLE_LOGGED__ = true;

      // Nice hello artwork for console
      // eslint-disable-next-line no-console
      console.log(
        '%c' +
          `
██╗  ██╗██╗
██║  ██║██║
███████║██║
██╔══██║██║
██║  ██║██║
╚═╝  ╚═╝╚═╝

(｡◕‿◕｡) Hey there! Welcome to my portfolio!
I'm a developer who loves building cool stuff.

🔗 GitHub: https://github.com/megasanjay
   Check out my other projects and contributions!

📦 Repo: https://github.com/megasanjay/sanjaysoundarajan
   Interested in knowing how I built this? Here's the source code!

🎨 Built with Next.js, TypeScript & Tailwind CSS
   Smooth animations and modern design included!

💡 Feel free to fork, modify, or use this as inspiration!
   If you like what you see, consider giving it a star! ⭐
          `,
        'color: #3b82f6; font-family: monospace; font-size: 12px; line-height: 1.2;',
      );
    }
  }, []);

  return (
    <div
      className={`${bodyFont.variable} ${displayFont.variable} ${monoFont.variable} h-full font-sans`}
    >
      {/* Outside the page, so the background, snow and cat stay mounted when
          navigating */}
      <Layout>
        <Component {...pageProps} />
      </Layout>
    </div>
  );
}

export default MyApp;
