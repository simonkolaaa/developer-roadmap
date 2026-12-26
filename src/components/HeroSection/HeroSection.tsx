import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { localizePath, t, type Lang } from '../../i18n/ui';

interface HeroSectionProps {
  lang?: Lang;
  roadmapCount?: number;
  personalCount?: number;
  coreCount?: number;
  bpCount?: number;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  lang = 'it',
  roadmapCount = 24,
  personalCount = 12,
  coreCount = 12,
  bpCount = 5,
}) => {
  const isEn = lang === 'en';

  const stats = [
    { value: String(roadmapCount), label: isEn ? 'ROADMAPS' : 'ROADMAP' },
    { value: String(personalCount), label: isEn ? 'PERSONAL' : 'PERSONALI' },
    { value: String(coreCount), label: isEn ? 'CORE' : 'CORE' },
    { value: String(bpCount), label: isEn ? 'GUIDES' : 'GUIDE' },
  ];

  return (
    <div className="container relative z-10 text-center" id="hero-text">
      <div className="flex flex-col items-center">
        <div className="mb-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 font-mono text-[10px] font-semibold tracking-[0.2em] text-violet-200 uppercase backdrop-blur-sm">
            <span className="inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" />
            {t(lang, 'home.badge')}
          </span>
        </div>

        <h1
          className="font-space-grotesk text-5xl font-bold tracking-tight uppercase sm:text-6xl md:text-7xl lg:text-8xl"
          style={{
            background:
              'linear-gradient(135deg, #FFFFFF 0%, #C4B5FD 48%, #22D3EE 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.035em',
          }}
        >
          SIMON KOLA
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-slate-300/90 sm:text-base">
          {isEn
            ? `${personalCount} curated personal roadmaps, ${coreCount} core engineering tracks, ${bpCount} best-practice guides, and a custom roadmap studio.`
            : `${personalCount} roadmap personali curate, ${coreCount} percorsi core selezionati, ${bpCount} guide di ingegneria e uno studio per creare mappe su misura.`}
        </p>

        <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-10">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col items-center">
              <span className="font-space-grotesk gradient-text text-3xl font-extrabold leading-none tabular-nums sm:text-4xl">
                {s.value}
              </span>
              <span className="mt-1.5 font-mono text-[10px] tracking-[0.22em] text-slate-400 uppercase">
                {s.label}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-9 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          <a
            href={localizePath('/roadmaps', lang)}
            data-astro-prefetch="hover"
            className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-violet-600 px-7 py-3 text-sm font-semibold text-white shadow-[0_12px_36px_rgba(139,92,246,0.38)] transition-all hover:-translate-y-0.5 hover:bg-violet-500 sm:w-auto"
          >
            <span>{isEn ? 'Explore Roadmaps' : 'Esplora Roadmaps'}</span>
            <ArrowRight className="h-4 w-4" />
          </a>

          <a
            href={localizePath('/ai', lang)}
            data-astro-prefetch="hover"
            className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.16] bg-white/[0.05] px-7 py-3 text-sm font-semibold text-slate-100 backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-cyan-400/55 hover:bg-white/[0.09] sm:w-auto"
          >
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <span>{isEn ? 'Create with AI' : 'Crea con AI'}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
