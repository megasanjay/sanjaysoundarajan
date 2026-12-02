import Link from 'next/link';
import React from 'react';

type InternalLinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  className?: string;
  children: React.ReactNode;
};

const InternalLink = React.forwardRef<HTMLAnchorElement, InternalLinkProps>(
  ({ children, href, className, ...rest }, ref) => {
    return (
      <Link
        ref={ref}
        href={href}
        className={`${className ?? ''} text-orange-600 underline decoration-orange-300 decoration-2 underline-offset-4 motion-safe:transition-colors hover:text-orange-700 hover:decoration-orange-600`}
        {...rest}
      >
        {children}
      </Link>
    );
  },
);

export default InternalLink;
