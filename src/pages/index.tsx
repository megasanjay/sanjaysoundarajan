import { Icon } from '@iconify/react';
import Head from 'next/head';
import * as React from 'react';
import LottieAnimation from '@/components/lotties';

import heroLottie from '~/lotties/hi.json';

import StyledButton from '@/components/buttons/StyledButton';
import Layout from '@/components/layout/Layout';
export default function Home() {
  return (
    <Layout>
      <Head>
        <title> Sanjay Soundarajan </title>
      </Head>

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
