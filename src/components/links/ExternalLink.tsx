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
        className={`${className} link link-underline link-underline-black text-orange-500 transition-[color] hover:text-orange-400`}
        target="_blank"
        rel="noopener noreferrer"
        {...rest}
      >
        {children}
      </a>
    );
  },
);

export default ExternalLink;
