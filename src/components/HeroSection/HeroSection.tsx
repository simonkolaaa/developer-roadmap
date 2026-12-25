import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { localizePath, t, type Lang } from '../../i18n/ui';

interface HeroSectionProps {
  lang?: Lang;
  roadmapCount?: number;
  personalCount?: number;
  bpCount?: number;
  videoCount?: number;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  lang = 'it',
  roadmapCount = 75,
  personalCount = 12,
  bpCount = 5,
  videoCount = 40,
}) => {
  const isEn = lang === 'en';

  const stats = [
    { value: String(roadmapCount), label: isEn ? 'ROADMAPS' : 'ROADMAP' },
    { value: String(personalCount), label: isEn ? 'PERSONAL' : 'PERSONALI' },
    { value: String(bpCount), label: isEn ? 'GUIDES' : 'GUIDE' },
    { value: String(videoCount), label: isEn ? 'VIDEOS' : 'VIDEO' },
  ];

  return (
    <section className="relative flex min-h-[500px] items-center justify-center overflow-hidden border-b border-white/[0.08] bg-[#090A14] pt-28 pb-16 sm:pt-32 sm:pb-20">
      {/* Subtle static dot grid & radial violet/cyan glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(139,92,246,0.38) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            maskImage:
              'radial-gradient(ellipse 72% 72% at 50% 48%, black, transparent)',
            WebkitMaskImage:
              'radial-gradient(ellipse 72% 72% at 50% 48%, black, transparent)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(139,92,246,0.16) 0%, rgba(34,211,238,0.05) 45%, transparent 75%)',
          }}
        />
      </div>

      <div className="container relative z-10 text-center" id="hero-text">
        <div className="flex flex-col items-center">
          <div className="mb-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/25 bg-violet-500/10 px-4 py-1.5 font-mono text-[10px] font-semibold tracking-[0.2em] text-violet-300 uppercase">
              <span className="inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" />
              {t(lang, 'home.badge')}
            </span>
          </div>

          <h1
            className="font-space-grotesk text-5xl font-bold tracking-tight uppercase sm:text-6xl md:text-7xl"
            style={{
              background:
                'linear-gradient(135deg, #A78BFA 0%, #818CF8 50%, #22D3EE 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              letterSpacing: '-0.03em',
            }}
          >
            SIMON KOLA
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {isEn
              ? `Curated personal notes, ${roadmapCount} interactive developer roadmaps, ${bpCount} engineering guides, and a custom roadmap studio.`
              : `Appunti personali curati, ${roadmapCount} roadmap interattive, ${bpCount} guide di ingegneria e uno studio per creare percorsi su misura.`}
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
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-500 sm:w-auto"
            >
              <span>{isEn ? 'Explore Roadmaps' : 'Esplora Roadmaps'}</span>
              <ArrowRight className="h-4 w-4" />
            </a>

            <a
              href={localizePath('/ai', lang)}
              data-astro-prefetch="hover"
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.04] px-6 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-cyan-400/50 hover:bg-white/[0.08] sm:w-auto"
            >
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <span>{isEn ? 'Create with AI' : 'Crea con AI'}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
