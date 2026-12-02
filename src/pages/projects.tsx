import { Icon } from '@iconify/react';
import Image from 'next/image';
import * as React from 'react';
import urlMetadata from 'url-metadata';

import Layout from '@/components/layout/Layout';
import Seo from '@/components/Seo';
import TechTooltip from '@/components/techTooltip/techTooltip';

type portfolioType = {
  title: string;
  id: string;
  image: string;
  description: string;
  tech: string[];
  github: string;
  url?: string;
};

type EEType = {
  title: string;
  id: string;
  description: string;
  tech: string[];
  github: string;
  url?: string;
  npm?: string;
  ogImage: string;
  badges: string[];
};

import initialJSON from '~/data/ee.json';
import projectsJSON from '~/data/projects.json';

interface PageProps {
  eeJSON: EEType[];
}

const Projects: React.FC<PageProps> = ({ eeJSON }) => {
  return (
    <Layout>
      <Seo
        title="Projects"
        path="/projects"
        description="Open-source projects by Sanjay Soundarajan, including FAIRhub, SODA for SPARC, SPARClink, FAIRshare and other tools for FAIR data and open science."
      />

      <main className="divide-y ">
        <section className="mx-auto flex w-full max-w-5xl flex-col px-3 pt-10 md:pt-20">
          <div className="flex flex-col items-start justify-center px-4 text-left text-xl text-slate-700">
            <h1 className="mb-2 mt-4 text-5xl font-bold tracking-tight text-slate-900 md:text-6xl">
              Projects
            </h1>

            <p className="mt-4 max-w-3xl leading-relaxed">
              A list of all the things I have been a part of. All of these
              projects are open source so you can check them out on GitHub.
            </p>

            <span className="mt-2 hidden text-xs italic">
              psst... I&apos;m listing everything here since it is fun to see
              all the projects I&apos;ve been a part of.
            </span>
          </div>

          <div className="mt-4 flex w-full flex-col items-start justify-center divide-y px-4 text-left text-xl text-slate-700">
            {projectsJSON.map((project: portfolioType) => (
              <article
                key={project.title}
                className="flex w-full flex-col py-10"
              >
                <h2 className="mb-5 text-3xl font-bold tracking-tight text-slate-900">
                  {project.title}
                </h2>

                <div className="grid w-full gap-6 md:grid-cols-[5fr_6fr] md:gap-10">
                  <div>
                    <Image
                      src={project.image}
                      alt={`screenshots of ${project.title}`}
                      width="1342"
                      height="975"
                      priority={true}
                    />
                  </div>

                  <div className="flex flex-col">
                    <div className="space-y-4 text-lg leading-relaxed text-slate-700">
                      {project.description.split('\n\n').map((para) => (
                        <p key={para}>{para}</p>
                      ))}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center">
                      {project.tech.map((tech: string) => (
                        <TechTooltip key={tech} tech={tech} />
                      ))}
                    </div>

                    <div className="mt-3 flex items-center gap-3 ml-2">
                      <a
                        href={project.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center transition-all rounded-sm hover:text-orange-600"
                        data-umami-event="Projects"
                        aria-label={`${project.title} on GitHub (opens in a new tab)`}
                        data-umami-event-type="GitHub link"
                        data-umami-event-id={project.id}
                      >
                        <Icon
                          icon="ant-design:github-filled"
                          aria-hidden
                          width="25"
                          height="25"
                        />
                      </a>
                      <a
                        href={project.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center transition-all rounded-sm hover:text-orange-600 "
                        data-umami-event="Projects"
                        aria-label={`${project.title} website (opens in a new tab)`}
                        data-umami-event-type="Demo link"
                        data-umami-event-id={project.id}
                      >
                        <Icon
                          icon="akar-icons:link-out"
                          aria-hidden
                          width="20"
                          height="20"
                        />
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto flex w-full max-w-5xl flex-col px-3 pb-32 pt-10 md:pt-10">
          <div className="flex flex-col items-start justify-center px-4 text-left text-xl text-slate-700">
            <h2 className="mb-2 mt-4 text-5xl font-bold tracking-tight text-slate-900">
              Everything else...
            </h2>

            <p className="mt-4 max-w-3xl leading-relaxed">
              Occasionally I work on projects that are born out of curiosity.
              The following list includes components, libraries, demos, starter
              templates and anything else that piqued my interest. All of these
              projects are open source so you can check them out on GitHub.
            </p>
          </div>

          <div className="mt-4 flex w-full flex-col items-start justify-center divide-y px-4 text-left text-xl text-slate-700">
            {eeJSON.map((project: EEType) => (
              <article
                key={project.title}
                className="flex w-full flex-col py-10"
              >
                <h3 className="mb-5 text-3xl font-bold tracking-tight text-slate-900">
                  {project.title}
                </h3>

                <div className="grid w-full gap-6 md:grid-cols-[5fr_6fr] md:items-start md:gap-10">
                  <div>
                    <Image
                      src={project.ogImage}
                      alt={`GitHub overview page for ${project.title}`}
                      width="1200"
                      height="600"
                      priority={true}
                      className="rounded-sm border border-slate-200"
                    />
                  </div>

                  <div className="flex flex-col">
                    <div className="space-y-4 text-lg leading-relaxed text-slate-700">
                      {project.description.split('\n\n').map((para) => (
                        <p key={para}>{para}</p>
                      ))}
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      {project.badges.map((url: string) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={url}
                          src={url}
                          alt=""
                          className="h-5 w-auto"
                        />
                      ))}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center">
                      {project.tech.map((tech: string) => (
                        <TechTooltip key={tech} tech={tech} />
                      ))}
                    </div>

                    <div className="mt-3 flex items-center gap-3 ml-2">
                      <a
                        href={project.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center transition-all rounded-sm hover:text-orange-600"
                        data-umami-event="Everything Else"
                        aria-label={`${project.title} on GitHub (opens in a new tab)`}
                        data-umami-event-type="GitHub link"
                        data-umami-event-id={project.id}
                      >
                        <Icon
                          icon="ant-design:github-filled"
                          aria-hidden
                          width="25"
                          height="25"
                        />
                      </a>
                      {project.npm && (
                        <a
                          href={project.npm}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center transition-all rounded-sm hover:text-orange-600"
                          data-umami-event="Everything Else"
                          aria-label={`${project.title} on npm (opens in a new tab)`}
                          data-umami-event-type="Npm link"
                          data-umami-event-id={project.id}
                        >
                          <Icon
                            icon="carbon:logo-npm"
                            aria-hidden
                            width="25"
                            height="25"
                          />
                        </a>
                      )}
                      {project.url && (
                        <a
                          href={project.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center transition-all rounded-sm hover:text-orange-600"
                          data-umami-event="Everything Else"
                          aria-label={`${project.title} website (opens in a new tab)`}
                          data-umami-event-type="Demo link"
                          data-umami-event-id={project.id}
                        >
                          <Icon
                            icon="akar-icons:link-out"
                            aria-hidden
                            width="20"
                            height="20"
                          />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </Layout>
  );
};

export async function getStaticProps() {
  const eeJSON = [];

  for (const project of initialJSON) {
    let ogImage = `https://images.unsplash.com/photo-1661516268426-271d93461c17?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1550&q=80`;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await urlMetadata(project.github).then(function (metadata: any) {
      if (metadata['og:image'] && metadata['og:image'] !== '') {
        ogImage = metadata['og:image'];
      }
    });

    eeJSON.push({
      ...project,
      ogImage,
    });
  }

  return {
    props: {
      eeJSON,
    },
  };
}

export default Projects;
