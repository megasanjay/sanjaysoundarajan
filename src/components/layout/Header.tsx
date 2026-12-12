import { Icon } from '@iconify/react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';

const navigationBarLinks = [
  { href: '/projects', label: 'Projects' },
  { href: '/games', label: 'Games' },
  { href: '/publications', label: 'Publications' },
  { href: '/about', label: 'About Me' },
  { href: '/hardware', label: 'Hardware' },
  { href: '/resume/SanjaySoundarajan-Resume.pdf', label: 'Resume' },
  // { href: '/gallery', label: 'Gallery' },
];

const socialLinks = [
  {
    href: 'https://github.com/megasanjay',
    label: 'GitHub',
    icon: 'akar-icons:github-fill',
    event: 'GitHub Profile',
  },
  {
    href: 'https://twitter.com/megasanjay',
    label: 'Twitter',
    icon: 'akar-icons:twitter-fill',
    event: 'Twitter Profile',
  },
  {
    href: 'https://www.linkedin.com/in/sanjay-soundarajan/',
    label: 'LinkedIn',
    icon: 'akar-icons:linkedin-box-fill',
    event: 'LinkedIn Profile',
  },
];

const linkBase =
  'rounded-sm font-display text-base font-medium lowercase motion-safe:transition-colors hover:text-orange-600';

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [onTop, setOnTop] = useState(true);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const router = useRouter();

  const isCurrent = (href: string) =>
    router.pathname.split('/').includes(href.replace('/', ''));

  useEffect(() => {
    const handleScroll = () => setOnTop(window.scrollY === 0);

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Move focus into the menu when it opens, and close it with Escape.
  useEffect(() => {
    if (!isOpen) return;

    closeButtonRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen]);

  const closeMenu = () => {
    setIsOpen(false);
    menuButtonRef.current?.focus();
  };

  const variants = {
    closed: { opacity: 0, x: '100%' },
    open: { opacity: 1, x: 0 },
  };

  return (
    <header
      className={`${onTop ? 'bg-white/70' : 'bg-white shadow-xs'} sticky top-0 z-10 motion-safe:transition-all`}
    >
      <div className="relative mx-auto flex h-14 max-w-screen-lg items-center justify-between">
        <Link
          href="/"
          className={`${linkBase} ml-4 font-bold`}
          aria-current={router.pathname === '/' ? 'page' : undefined}
          data-umami-event="Nav - Home"
        >
          Home
        </Link>

        <div
          className={
            (process.env.NODE_ENV === `development` ? `debug-screens ` : ``) +
            `relative flex items-center pr-1`
          }
        >
          <nav aria-label="Main">
            <ul className="hidden items-center space-x-5 md:flex">
              {navigationBarLinks.map(({ href, label }) => (
                <li key={`${href}${label}`}>
                  <Link
                    href={href}
                    className={`${linkBase} ${
                      isCurrent(href) ? 'text-orange-600' : ''
                    }`}
                    aria-current={isCurrent(href) ? 'page' : undefined}
                    data-umami-event="Nav link"
                    data-umami-event-label={label}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <button
            ref={menuButtonRef}
            type="button"
            aria-label="Open menu"
            aria-expanded={isOpen}
            aria-controls="mobile-menu"
            className="flex items-center justify-center rounded-sm p-2 hover:bg-slate-100 hover:text-orange-600 md:hidden"
            onClick={() => setIsOpen(true)}
            data-umami-event="Mobile menu - open"
          >
            <Icon icon="bytesize:menu" width="25" height="25" aria-hidden />
          </button>

          <div className="mx-4 h-6 w-px bg-slate-400" aria-hidden />

          <ul className="flex items-center" aria-label="Social profiles">
            {socialLinks.map(({ href, label, icon, event }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label} (opens in a new tab)`}
                  className="mx-1 flex items-center rounded-sm p-1 motion-safe:transition-colors hover:text-orange-600"
                  data-umami-event={event}
                >
                  <Icon icon={icon} width="25" height="25" aria-hidden />
                </a>
              </li>
            ))}
          </ul>

          <motion.nav
            id="mobile-menu"
            aria-label="Main"
            initial="closed"
            animate={isOpen ? 'open' : 'closed'}
            variants={variants}
            // Keep the closed menu out of the tab order and accessibility tree.
            inert={!isOpen}
            className="fixed right-0 top-0 z-20 h-screen border-l border-slate-200 bg-white px-2 md:hidden"
          >
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Close menu"
              className="mb-2 ml-auto mr-2 mt-3 flex items-center rounded-sm p-1 hover:text-orange-600"
              onClick={closeMenu}
              data-umami-event="Mobile menu - close"
            >
              <Icon icon="ci:close-big" width={25} height={25} aria-hidden />
            </button>

            <ul className="flex flex-col text-right">
              {navigationBarLinks.map(({ href, label }) => (
                <li key={`${href}${label}`}>
                  <Link
                    href={href}
                    className={`block px-3 py-2 hover:bg-slate-100 ${linkBase} ${
                      isCurrent(href) ? 'text-orange-600' : ''
                    }`}
                    aria-current={isCurrent(href) ? 'page' : undefined}
                    onClick={() => setIsOpen(false)}
                    data-umami-event="Mobile nav link"
                    data-umami-event-label={label}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.nav>
        </div>
      </div>
    </header>
  );
}
