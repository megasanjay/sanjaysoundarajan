import React from 'react';

import ExternalLink from '@/components/links/ExternalLink';
import InternalLink from '@/components/links/InternalLink';

type StyledLinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  className?: string;
  children: React.ReactNode;
};

const StyledLink = React.forwardRef<HTMLAnchorElement, StyledLinkProps>(
  ({ children, href, className, ...rest }, ref) => {
    const isExternal = href.startsWith('http') || href.startsWith('https');

    return (
      <>
        {isExternal ? (
          <ExternalLink href={href} className={className} ref={ref} {...rest}>
            {children}
          </ExternalLink>
        ) : (
          <InternalLink href={href} className={className} ref={ref} {...rest}>
            {children}
          </InternalLink>
        )}
      </>
    );
  },
);

export default StyledLink;
