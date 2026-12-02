import Head from 'next/head';
import * as React from 'react';

export const SITE_URL = 'https://sanjaysoundarajan.dev';
export const SITE_NAME = 'Sanjay Soundarajan';

const DEFAULT_DESCRIPTION =
  'Sanjay Soundarajan is a Research Software Engineer at the FAIR Data Innovations Hub, building open-source tools for open science, FAIR data, and biomedical research.';

const PERSON_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': `${SITE_URL}/#person`,
  name: 'Sanjay Soundarajan',
  url: SITE_URL,
  jobTitle: 'Research Software Engineer',
  worksFor: {
    '@type': 'Organization',
    name: 'FAIR Data Innovations Hub',
    url: 'https://fairdataihub.org',
  },
  sameAs: [
    'https://github.com/megasanjay',
    'https://www.linkedin.com/in/sanjay-soundarajan/',
    'https://twitter.com/megasanjay',
    'https://orcid.org/0000-0003-2829-8032',
    'https://scholar.google.com/citations?user=4_FJnd8AAAAJ',
    'https://www.researchgate.net/profile/Sanjay-Soundarajan',
  ],
};

type SeoProps = {
  /** Page name, e.g. "Projects". Omit on the homepage. */
  title?: string;
  description?: string;
  /** Path of the page, e.g. "/projects". */
  path: string;
  /** Extra JSON-LD objects for this page. */
  jsonLd?: object[];
  noindex?: boolean;
};

export default function Seo({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  jsonLd = [],
  noindex = false,
}: SeoProps) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  const url = path === '/' ? SITE_URL : `${SITE_URL}${path}`;
  const image = `${SITE_URL}/api/og${
    title ? `?title=${encodeURIComponent(title)}` : ''
  }`;
  const imageAlt = title ? `${title} — ${SITE_NAME}` : SITE_NAME;

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta
        name="robots"
        content={noindex ? 'noindex, follow' : 'index, follow'}
      />
      {!noindex && <link rel="canonical" href={url} />}

      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_US" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={imageAlt} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@megasanjay" />
      <meta name="twitter:creator" content="@megasanjay" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:image:alt" content={imageAlt} />

      {[PERSON_JSON_LD, ...jsonLd].map((data, i) => (
        <script
          key={`jsonld-${i}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
        />
      ))}
    </Head>
  );
}
