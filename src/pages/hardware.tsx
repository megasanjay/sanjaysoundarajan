import { Icon } from '@iconify/react';
import * as React from 'react';

import Layout from '@/components/layout/Layout';
import Seo from '@/components/Seo';

type Spec = {
  label: string;
  value: string | string[];
};

type SpecGroup = {
  title?: string;
  specs: Spec[];
};

type Machine = {
  id: string;
  name: string;
  role: string;
  icon: string;
  // Optional so devices without known figures are left out of the totals.
  ramGB?: number;
  storageTB?: number;
  groups: SpecGroup[];
};

const machines: Machine[] = [
  {
    id: 'desktop',
    name: 'Desktop',
    role: 'Gaming rig and local LLM server',
    icon: 'ph:desktop-tower',
    ramGB: 32,
    storageTB: 8,
    groups: [
      {
        title: 'Core',
        specs: [
          { label: 'CPU', value: 'AMD Ryzen 7 9800X3D' },
          { label: 'GPU', value: 'Gigabyte Aorus RTX 5090' },
          { label: 'RAM', value: '32GB DDR5 6000MHz CL30' },
          { label: 'Motherboard', value: 'ASRock X870E Nova' },
          { label: 'PSU', value: 'Lian Li Edge 1300W' },
          { label: 'Case', value: 'Lian Li O11D EVO RGB' },
        ],
      },
      {
        title: 'Local LLM',
        specs: [
          { label: 'Model', value: 'Qwen4 35B A3B' },
          { label: 'Runtime', value: 'LM Studio' },
        ],
      },
      {
        title: 'Storage',
        specs: [
          {
            label: 'Drives',
            value: [
              '2TB PCIe 5.0 x2 NVMe SSD',
              '2TB PCIe 3.0 x4 NVMe SSD',
              '4TB PCIe 4.0 x4 NVMe SSD',
            ],
          },
        ],
      },
      {
        title: 'Peripherals',
        specs: [
          {
            label: 'Display',
            value: 'Alienware AW3423DWF 34" QD-OLED WQHD 165Hz',
          },
          { label: 'Keyboard', value: 'Razer Huntsman V3 Pro' },
          { label: 'Mouse', value: 'Razer Viper V3 Pro' },
        ],
      },
      {
        title: 'Audio',
        specs: [
          {
            label: 'Headphones',
            value: 'Sennheiser HD 599 SE',
          },
          {
            label: 'DAC / amp',
            value: 'Fosi Audio K5 Pro',
          },
          {
            label: 'Microphone',
            value: 'Fifine AmpliGame AM8',
          },
        ],
      },
    ],
  },
  {
    id: 'macbook-pro-m5',
    name: 'MacBook Pro 14" M5 Pro',
    role: 'Main developer machine',
    icon: 'ph:laptop',
    ramGB: 48,
    storageTB: 1,
    groups: [
      {
        specs: [
          { label: 'Chip', value: 'Apple M5 Pro' },
          { label: 'RAM', value: '48GB unified memory' },
          { label: 'Storage', value: '1TB SSD' },
          { label: 'Audio', value: 'AirPods Pro 2' },
        ],
      },
    ],
  },
  {
    id: 'macbook-pro-14-m4',
    name: 'MacBook Pro 14" M4',
    role: 'Everyday laptop',
    icon: 'ph:laptop',
    ramGB: 24,
    storageTB: 1,
    groups: [
      {
        specs: [
          { label: 'Chip', value: 'Apple M4' },
          { label: 'RAM', value: '24GB unified memory' },
          { label: 'Storage', value: '1TB SSD' },
          { label: 'Audio', value: 'AirPods Pro 3' },
        ],
      },
    ],
  },
  {
    id: 'ipad-pro-11-m5',
    name: 'iPad Pro 11" M5',
    role: 'Tablet',
    icon: 'ph:device-tablet',
    groups: [
      {
        specs: [
          { label: 'Chip', value: 'Apple M5' },
          { label: 'Audio', value: 'Bose QuietComfort 45' },
        ],
      },
    ],
  },
  {
    id: 'framework-13',
    name: 'Framework Laptop 13',
    role: 'Modular dev laptop',
    icon: 'ph:laptop',
    ramGB: 64,
    storageTB: 1,
    groups: [
      {
        specs: [
          { label: 'CPU', value: 'AMD Ryzen 5 7640U' },
          { label: 'RAM', value: '64GB DDR5 6000MHz' },
          { label: 'Storage', value: '1TB NVMe SSD' },
        ],
      },
    ],
  },
  {
    id: 'plex-server',
    name: 'Plex Server',
    role: 'Media server',
    icon: 'ph:hard-drives',
    ramGB: 20,
    storageTB: 30.25,
    groups: [
      {
        specs: [
          { label: 'CPU', value: 'Intel Core i5-7500' },
          { label: 'RAM', value: '20GB' },
          {
            label: 'Storage',
            value: ['250GB SATA SSD (boot)', '14TB HDD', '16TB HDD'],
          },
        ],
      },
    ],
  },
];

const SpecRows: React.FC<{ group: SpecGroup }> = ({ group }) => (
  <div>
    {group.title ? (
      <h3 className="mb-1 font-mono text-xs uppercase tracking-wider text-orange-600">
        {group.title}
      </h3>
    ) : null}

    <dl className="border-t border-slate-200">
      {group.specs.map((spec) => (
        <div
          key={spec.label}
          className="grid grid-cols-[7rem_1fr] gap-4 border-b border-slate-200 py-2.5 sm:grid-cols-[9rem_1fr]"
        >
          <dt className="text-sm text-slate-500">{spec.label}</dt>
          <dd className="font-mono text-sm text-slate-900">
            {Array.isArray(spec.value) ? (
              <ul className="space-y-1">
                {spec.value.map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ul>
            ) : (
              spec.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  </div>
);

const MachineSection: React.FC<{
  machine: Machine;
  index: number;
  lead?: boolean;
}> = ({ machine, index, lead }) => (
  <section
    aria-labelledby={machine.id}
    className={`grid gap-x-10 gap-y-4 border-t border-slate-900 md:grid-cols-[19rem_1fr] ${
      lead ? 'py-10' : 'py-8'
    }`}
  >
    <header>
      <div className="flex items-center gap-2 text-slate-500">
        <span className="font-mono text-xs">
          {String(index + 1).padStart(2, '0')}
        </span>
        <Icon
          icon={machine.icon}
          width={lead ? 22 : 18}
          height={lead ? 22 : 18}
          aria-hidden
        />
      </div>
      <h2
        id={machine.id}
        className={`mt-2 font-bold leading-tight text-slate-900 ${
          lead ? 'text-3xl' : 'text-2xl'
        }`}
      >
        {machine.name}
      </h2>
      <p className="mt-1 text-sm text-slate-600">{machine.role}</p>
    </header>

    <div className="space-y-6">
      {machine.groups.map((group, gi) => (
        <SpecRows key={group.title ?? gi} group={group} />
      ))}
    </div>
  </section>
);

export default function Hardware() {
  const totalRam = machines.reduce((sum, m) => sum + (m.ramGB ?? 0), 0);
  const totalStorage = Math.round(
    machines.reduce((sum, m) => sum + (m.storageTB ?? 0), 0),
  );

  const totals = [
    { label: 'devices', value: String(machines.length) },
    { label: 'RAM', value: `${totalRam}GB` },
    { label: 'storage', value: `~${totalStorage}TB` },
  ];

  return (
    <Layout>
      <Seo
        title="Hardware"
        path="/hardware"
        description="The computers, peripherals and audio gear Sanjay Soundarajan uses every day for software development."
      />

      <main className="h-full min-h-[calc(100vh-56px)]">
        <div className="mx-auto w-full max-w-5xl px-7 pb-32 pt-14 md:pt-24">
          <h1 className="text-5xl font-bold leading-none text-slate-900">
            Hardware
          </h1>

          <p className="mt-5  text-lg text-slate-700">
            What I use for development and gaming, plus the box that keeps the
            media library running.
          </p>

          <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-2 font-mono text-sm text-slate-500">
            {totals.map((t) => (
              <div
                key={t.label}
                className="flex flex-row-reverse items-baseline justify-end gap-2"
              >
                <dt>{t.label}</dt>
                <dd className="text-xl font-semibold text-slate-900">
                  {t.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-12 border-b border-slate-900">
            {machines.map((machine, i) => (
              <MachineSection
                key={machine.id}
                machine={machine}
                index={i}
                lead={i === 0}
              />
            ))}
          </div>
        </div>
      </main>
    </Layout>
  );
}
