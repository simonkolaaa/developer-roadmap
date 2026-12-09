import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { localizePath, type Lang } from '../../i18n/ui';

interface HeroSectionProps {
  favoriteRoadmaps?: string[];
  lang?: Lang;
  totalBlueprints?: number;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  lang = 'it',
  totalBlueprints = 80,
}) => {
  const isEn = lang === 'en';

  const stats = [
    { value: String(totalBlueprints), label: isEn ? 'BLUEPRINTS' : 'MAPPE' },
    { value: '12', label: isEn ? 'PERSONAL NOTES' : 'PERSONALI' },
    { value: '41', label: isEn ? 'VIDEOS' : 'VIDEO' },
    { value: '∞', label: isEn ? 'CUSTOM AI' : 'MAPPE AI' },
  ];

  return (
    <section
      className="relative flex min-h-[540px] items-center justify-center overflow-hidden pt-28 pb-20 md:min-h-[620px]"
      style={{
        background: 'var(--color-bg)',
        borderBottom: '1px solid rgba(139,92,246,0.14)',
      }}
    >
      {/* Subtle Static Dot Grid & Soft Violet/Cyan Radial Glow (0% CPU) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(139,92,246,0.35) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            maskImage:
              'radial-gradient(ellipse 72% 72% at 50% 50%, black, transparent)',
            WebkitMaskImage:
              'radial-gradient(ellipse 72% 72% at 50% 50%, black, transparent)',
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

      {/* Centered Content */}
      <div className="container relative z-10 px-5 text-center" id="hero-text">
        <div className="flex flex-col items-center justify-center">
          {/* Pill Tagline */}
          <div className="mb-5">
            <span
              className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-mono text-[10px] tracking-[0.25em] uppercase"
              style={{
                border: '1px solid rgba(139,92,246,0.3)',
                background: 'rgba(139,92,246,0.1)',
                color: '#A78BFA',
              }}
            >
              <span
                className="inline-flex h-1.5 w-1.5 rounded-full"
                style={{ background: '#22D3EE' }}
              />
              {isEn
                ? 'Creative Developer & Learning Portal'
                : 'Portale Ingegneristico & Roadmaps'}
            </span>
          </div>

          {/* Main Display Title */}
          <h1
            className="font-space-grotesk text-5xl font-extrabold tracking-tight uppercase sm:text-6xl md:text-7xl"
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

          {/* Subtitle */}
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {isEn
              ? 'Personal engineering notes, 75 interactive developer roadmaps, best practices and a custom studio with Manual, Gemini AI or local Ollama generation.'
              : 'Appunti personali di ingegneria, 75 roadmap interattive, best practice e uno studio di creazione manuale, con Gemini AI oppure con Ollama in locale.'}
          </p>

          {/* Minimalist Line */}
          <svg
            viewBox="0 0 600 20"
            className="mx-auto mt-7 h-5 w-full max-w-md overflow-visible opacity-60"
            aria-hidden="true"
          >
            <path
              d="M 0 10 Q 150 2 300 10 T 600 10"
              fill="none"
              stroke="url(#heroLineGrad)"
              strokeWidth="1.5"
            />
            <defs>
              <linearGradient id="heroLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(139,92,246,0)" />
                <stop offset="50%" stopColor="rgba(139,92,246,0.7)" />
                <stop offset="100%" stopColor="rgba(34,211,238,0)" />
              </linearGradient>
            </defs>
          </svg>

          {/* Stats Row */}
          <div className="mt-7 flex flex-wrap justify-center gap-6 sm:gap-10 md:gap-14">
            {stats.map((s) => (
              <div
                key={s.label}
                className="flex min-w-[78px] flex-col items-center sm:min-w-[96px]"
              >
                <span
                  className="font-space-grotesk text-2xl font-extrabold leading-none tracking-tight tabular-nums sm:text-3xl md:text-4xl"
                  style={{
                    background: 'linear-gradient(135deg, #A78BFA, #22D3EE)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}
                >
                  {s.value}
                </span>
                <span className="mt-1.5 font-mono text-[9px] tracking-[0.28em] text-slate-400 uppercase sm:text-[10px]">
                  {s.label}
                </span>
              </div>
            ))}
          </div>

          {/* CTA Buttons */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href={localizePath('/roadmaps', lang)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_28px_rgba(139,92,246,0.4)]"
              style={{
                background: 'linear-gradient(135deg, #7C3AED, #0891B2)',
              }}
            >
              <span>{isEn ? 'Explore Roadmaps' : 'Esplora Roadmaps'}</span>
              <ArrowRight className="h-4 w-4" />
            </a>

            <a
              href={localizePath('/ai', lang)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-violet-500/30 bg-[#12122A]/90 px-6 py-3 text-sm font-semibold text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/50 hover:text-white"
            >
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <span>
                {isEn ? 'Create Custom / AI' : 'Crea Mappa / AI'}
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
