import * as React from 'react';

import Layout from '@/components/layout/Layout';
import ProjectCard, { ProjectType } from '@/components/ProjectCard';
import Seo from '@/components/Seo';

import gamesJSON from '~/data/games.json';

const Games: React.FC = () => {
  return (
    <Layout>
      <Seo
        title="Games"
        path="/games"
        description="Small open-source browser games by Sanjay Soundarajan, including Driftword, a calm word puzzle, One Off, a word ladder game, and Colorize, a game where you find the odd color out."
      />

      <main>
        <section className="mx-auto flex w-full max-w-5xl flex-col px-3 pb-32 pt-10 md:pt-20">
          <div className="flex flex-col items-start justify-center px-4 text-left text-xl text-slate-700">
            <h1 className="mb-2 mt-4 text-5xl font-bold tracking-tight text-slate-900 md:text-6xl">
              Games
            </h1>

            <p className="mt-4 leading-relaxed">
              Small games I have made for fun. You can play them in your
              browser, and the code is on GitHub.
            </p>
          </div>

          <div className="mt-4 flex w-full flex-col items-start justify-center divide-y px-4 text-left text-xl text-slate-700">
            {gamesJSON.map((game: ProjectType) => (
              <ProjectCard key={game.id} project={game} event="Games" />
            ))}
          </div>
        </section>
      </main>
    </Layout>
  );
};

export default Games;
