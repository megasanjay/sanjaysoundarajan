import React from 'react';

type ExternalLinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  className?: string;
  children: React.ReactNode;
};

const ExternalLink = React.forwardRef<HTMLAnchorElement, ExternalLinkProps>(
  ({ children, href, className, ...rest }, ref) => {
    return (
      <a
        ref={ref}
        href={href}
        className={`${className ?? ''} text-orange-600 underline decoration-orange-300 decoration-2 underline-offset-4 motion-safe:transition-colors hover:text-orange-700 hover:decoration-orange-600`}
        target="_blank"
        rel="noopener noreferrer"
        {...rest}
      >
        {children}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  },
);

export default ExternalLink;
