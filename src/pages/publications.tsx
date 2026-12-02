import { Icon } from '@iconify/react';
import * as React from 'react';

type publicationType = {
  title: string;
  id: string;
  authors: string;
  url: string;
  conferenceTitle?: string;
  citation?: string;
  doi: string;
  abstract?: string;
};

import StyledButton from '@/components/buttons/StyledButton';
import Layout from '@/components/layout/Layout';
import Seo from '@/components/Seo';
import StyledLink from '@/components/links/StyledLink';

import PublicationsJSON from '~/data/publications.json';

const publicationsJsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: (
      PublicationsJSON as (publicationType & { publicationDate?: string })[]
    ).map((publication, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'ScholarlyArticle',
        headline: publication.title,
        name: publication.title,
        url: publication.url,
        ...(publication.doi && {
          sameAs: `https://doi.org/${publication.doi}`,
        }),
        ...(publication.publicationDate && {
          datePublished: publication.publicationDate,
        }),
        ...(publication.conferenceTitle && {
          isPartOf: {
            '@type': 'Periodical',
            name: publication.conferenceTitle,
          },
        }),
        author: { '@id': 'https://sanjaysoundarajan.dev/#person' },
      },
    })),
  },
];

const profiles = [
  {
    label: 'ORCID',
    href: 'https://orcid.org/0000-0003-2829-8032',
    icon: 'academicons:orcid',
  },
  {
    label: 'Google Scholar',
    href: 'https://scholar.google.com/citations?user=4_FJnd8AAAAJ&hl=en',
    icon: 'simple-icons:googlescholar',
  },
  {
    label: 'ResearchGate',
    href: 'https://www.researchgate.net/profile/Sanjay-Soundarajan',
    icon: 'simple-icons:researchgate',
  },
  {
    label: 'Scholar Data',
    href: 'https://scholardata.io/users/01KRZ0JMQ068Y8X0ZN2KTA102Z',
    icon: 'mdi:database-search-outline',
  },
];

export default function Publications() {
  return (
    <Layout>
      <Seo
        title="Publications"
        path="/publications"
        description="Peer-reviewed publications and research by Sanjay Soundarajan on FAIR data, open science, biomedical data sharing and responsible AI."
        jsonLd={publicationsJsonLd}
      />

      <main>
        <section className="mx-auto flex w-full max-w-5xl flex-col px-3 pb-32 pt-10 md:pt-20">
          <div className="flex flex-col items-start justify-center px-4 text-left text-xl text-slate-700">
            <h1 className="mb-4 mt-4 text-5xl font-bold tracking-tight text-slate-900 md:text-6xl">
              Publications & Research
            </h1>

            <p className="mt-4 max-w-3xl leading-relaxed">
              All my research work, that has been published (in reverse
              chronological order), is listed here. If you are interested in
              reading any specific publication, please reach out to me at{' '}
              <StyledLink
                href="mailto:contact@sanjaysoundarajan.dev"
                data-umami-event="Contact me - email link"
              >
                contact@sanjaysoundarajan.dev
              </StyledLink>{' '}
              for the full text.
            </p>

            <ul
              className="mt-6 flex flex-wrap items-center gap-3"
              aria-label="Research profiles"
            >
              {profiles.map((profile) => (
                <li key={profile.label}>
                  <StyledButton
                    href={profile.href}
                    data-umami-event="Publications - profile button"
                    data-umami-event-profile={profile.label}
                  >
                    <span className="flex items-center space-x-2 text-base">
                      <Icon
                        icon={profile.icon}
                        width="20"
                        height="20"
                        aria-hidden
                      />
                      <span>{profile.label}</span>
                    </span>
                  </StyledButton>
                </li>
              ))}
            </ul>
          </div>

          <ol className="mt-12 border-b border-slate-900 px-4 text-slate-800">
            {PublicationsJSON.map((publication: publicationType) => (
              <li
                key={publication.title}
                className="border-t border-slate-900 py-8"
              >
                <article className="flex w-full flex-col">
                  <h2 className="text-xl font-semibold leading-snug md:text-2xl">
                    <StyledLink
                      href={publication.url}
                      data-umami-event="Publications"
                      data-umami-event-type="Title url"
                      data-umami-event-id={publication.id}
                    >
                      {publication.title}
                    </StyledLink>
                  </h2>

                  <p className="mt-2 text-base text-slate-700">
                    {publication.authors}
                  </p>

                  {publication.conferenceTitle && (
                    <p className="mt-1 text-base italic text-slate-600">
                      {publication.conferenceTitle}
                    </p>
                  )}

                  {publication.doi && (
                    <p className="mt-2 text-sm text-slate-600">
                      <span className="mr-2 font-display font-semibold uppercase tracking-wider text-slate-500">
                        DOI
                      </span>
                      <StyledLink
                        href={publication.url}
                        className="break-all"
                        data-umami-event="Publications"
                        data-umami-event-type="DOI link"
                        data-umami-event-id={publication.id}
                      >
                        {publication.doi}
                      </StyledLink>
                    </p>
                  )}

                  <div className="mt-4 space-y-2">
                    {publication.abstract && (
                      <details className="group text-base">
                        <summary
                          className="w-fit cursor-pointer rounded-sm font-medium text-slate-700 hover:text-orange-600"
                          data-umami-event="Publications"
                          data-umami-event-type="Expand abstract"
                          data-umami-event-id={publication.id}
                        >
                          Abstract
                        </summary>
                        <p className="mt-2 max-w-3xl border-l-2 border-orange-300 pl-4 text-base leading-relaxed text-slate-700">
                          {publication.abstract}
                        </p>
                      </details>
                    )}

                    {publication.citation && (
                      <details className="text-base">
                        <summary
                          className="w-fit cursor-pointer rounded-sm font-medium text-slate-700 hover:text-orange-600"
                          data-umami-event="Publications"
                          data-umami-event-type="Expand citation"
                          data-umami-event-id={publication.id}
                        >
                          Citation
                        </summary>
                        <p className="mt-2 max-w-3xl wrap-break-word border-l-2 border-orange-300 pl-4 text-sm leading-relaxed text-slate-700">
                          {publication.citation}
                        </p>
                      </details>
                    )}
                  </div>
                </article>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </Layout>
  );
}
