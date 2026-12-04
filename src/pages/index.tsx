import { Icon } from '@iconify/react';
import * as React from 'react';
import LottieAnimation from '@/components/lotties';

import heroLottie from '~/lotties/hi.json';

import StyledButton from '@/components/buttons/StyledButton';
import Layout from '@/components/layout/Layout';
import Seo from '@/components/Seo';
export default function Home() {
  return (
    <Layout>
      <Seo path="/" />

      <main className="h-[calc(100vh-56px)] flex items-center">
        <section className="mx-auto flex w-full max-w-screen-lg flex-col px-3">
          <div className="mb-16 flex w-full justify-center md:justify-start ">
            <LottieAnimation
              animationData={heroLottie}
              width={250}
              height={250}
            />
          </div>

          <div className="flex flex-col items-start justify-center px-4">
            <a
              href="https://kato.day"
              target="_blank"
              rel="noopener noreferrer"
              data-umami-event="Home - kato.day badge"
              className="group inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 py-1 pl-1 pr-3 text-sm font-medium text-slate-700 motion-safe:transition-colors hover:border-orange-400 hover:bg-orange-100 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              <span className="rounded-full bg-orange-600 px-2 py-0.5 text-xs font-semibold text-white">
                New
              </span>
              <span>
                Try{' '}
                <span className="font-semibold text-orange-700">kato.day</span>
              </span>
              <Icon
                icon="ri:arrow-right-line"
                width="16"
                height="16"
                aria-hidden
                className="text-orange-600 motion-safe:transition-transform group-hover:translate-x-0.5"
              />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>

            <h1 className="mt-4 text-5xl font-bold tracking-tight md:text-7xl">
              Hi! I&apos;m Sanjay
            </h1>

            <p className="mt-6 max-w-3xl text-2xl leading-snug text-slate-700 md:text-3xl">
              I&apos;m a Research Software Engineer for the FAIR Data
              Innovations Hub and I build tools for open science.
            </p>

            <div className="mt-8">
              <StyledButton
                href="/about"
                data-umami-event="Home - About Me button"
              >
                <span className="flex items-center space-x-2">
                  <Icon
                    icon="ri:user-5-fill"
                    width="20"
                    height="20"
                    aria-hidden
                  />
                  <span>About Me</span>
                </span>
              </StyledButton>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
