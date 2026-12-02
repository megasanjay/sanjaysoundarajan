import Link from 'next/link';
import React from 'react';

type BaseProps = {
  children: React.ReactNode;
};

type AsButton = BaseProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

type AsLink = BaseProps &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

type StyledButtonProps = AsButton | AsLink;

const classes =
  'group relative inline-flex cursor-pointer items-center justify-start overflow-hidden rounded-sm bg-slate-100 py-3 pl-4 pr-12 font-semibold text-orange-700 motion-safe:transition-all motion-safe:duration-150 motion-safe:ease-in-out hover:pl-10 hover:pr-6 focus-visible:pl-10 focus-visible:pr-6';

const Arrow = () => (
  <svg
    className="h-5 w-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      d="M14 5l7 7m0 0l-7 7m7-7H3"
    />
  </svg>
);

const Inner = ({ children }: BaseProps) => (
  <>
    <span
      aria-hidden="true"
      className="absolute bottom-0 left-0 h-1 w-full bg-orange-600 motion-safe:transition-all motion-safe:duration-150 group-hover:h-full group-focus-visible:h-full"
    />
    <span
      aria-hidden="true"
      className="absolute right-0 pr-4 text-orange-600 motion-safe:duration-200 group-hover:translate-x-12 group-focus-visible:translate-x-12"
    >
      <Arrow />
    </span>
    <span
      aria-hidden="true"
      className="absolute left-0 -translate-x-12 pl-2.5 text-white motion-safe:duration-200 group-hover:translate-x-0 group-focus-visible:translate-x-0"
    >
      <Arrow />
    </span>
    <span className="relative w-full text-left motion-safe:transition-colors motion-safe:duration-200 group-hover:text-white group-focus-visible:text-white">
      {children}
    </span>
  </>
);

/**
 * Renders a <button>, or a link styled as a button when `href` is given.
 * Never wrap this in another link — pass `href` instead.
 */
const StyledButton = (props: StyledButtonProps) => {
  if (props.href !== undefined) {
    const { children, href, ...rest } = props;
    const isExternal = /^https?:\/\//.test(href) || href.endsWith('.pdf');

    if (isExternal) {
      return (
        <a
          href={href}
          className={classes}
          target="_blank"
          rel="noopener noreferrer"
          {...rest}
        >
          <Inner>{children}</Inner>
        </a>
      );
    }

    return (
      <Link href={href} className={classes} {...rest}>
        <Inner>{children}</Inner>
      </Link>
    );
  }

  const { children, type = 'button', ...rest } = props;

  return (
    <button type={type} className={classes} {...rest}>
      <Inner>{children}</Inner>
    </button>
  );
};

export default StyledButton;
