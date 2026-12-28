import { Icon } from '@iconify/react';
import Image from 'next/image';

import TechTooltip from '@/components/techTooltip/techTooltip';

export type ProjectType = {
  title: string;
  id: string;
  image: string;
  description: string;
  tech: string[];
  github: string;
  url?: string;
  productHunt?: string;
};

type ProjectCardProps = {
  project: ProjectType;
  /** Umami event name for the card's links. */
  event: string;
};

export default function ProjectCard({ project, event }: ProjectCardProps) {
  return (
    <article className="flex w-full flex-col py-10">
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
            {project.productHunt && (
              <a
                href={project.productHunt}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center transition-all rounded-sm hover:text-orange-600"
                data-umami-event={event}
                aria-label={`${project.title} on Product Hunt (opens in a new tab)`}
                data-umami-event-type="Product Hunt link"
                data-umami-event-id={project.id}
              >
                <Icon
                  icon="simple-icons:producthunt"
                  aria-hidden
                  width="22"
                  height="22"
                />
              </a>
            )}
            <a
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center transition-all rounded-sm hover:text-orange-600"
              data-umami-event={event}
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
              data-umami-event={event}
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
  );
}
