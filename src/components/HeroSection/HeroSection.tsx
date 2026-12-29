import React, { useEffect, useState } from 'react';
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
  roadmapCount = 33,
  personalCount = 21,
  coreCount = 12,
  bpCount = 11,
}) => {
  const isEn = lang === 'en';
  const targets = [roadmapCount, personalCount, coreCount, bpCount];
  // SSR renders final visible state cleanly to avoid hydration mismatch
  const [counts, setCounts] = useState<number[]>(targets);
  const [titleWaiting, setTitleWaiting] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setCounts(targets);
      setTitleWaiting(false);
      return;
    }

    let rafId = 0;
    let fallbackTimer = 0;

    const runCountUp = () => {
      const duration = 650;
      const start = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        // Cubic ease-out
        const eased = 1 - Math.pow(1 - progress, 3);
        setCounts(targets.map((val) => Math.round(val * eased)));
        if (progress < 1) {
          rafId = window.requestAnimationFrame(step);
        }
      };
      rafId = window.requestAnimationFrame(step);
    };

    const revealHero = () => {
      window.clearTimeout(fallbackTimer);
      setTitleWaiting(false);
      runCountUp();
    };

    const win = window as Window & { __devRoadmapsIntroPlaying?: boolean };
    if (win.__devRoadmapsIntroPlaying) {
      setTitleWaiting(true);
      window.addEventListener('devroadmaps:intro-done', revealHero, { once: true });
      // Safety fallback so title is never stuck invisible
      fallbackTimer = window.setTimeout(revealHero, 4500);
      return () => {
        window.removeEventListener('devroadmaps:intro-done', revealHero);
        window.clearTimeout(fallbackTimer);
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }

    runCountUp();
    return () => {
      window.clearTimeout(fallbackTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [roadmapCount, personalCount, coreCount, bpCount]);

  const stats = [
    { value: counts[0], label: isEn ? 'ROADMAPS' : 'ROADMAP' },
    { value: counts[1], label: isEn ? 'PERSONAL' : 'PERSONALI' },
    { value: counts[2], label: isEn ? 'CORE' : 'CORE' },
    { value: counts[3], label: isEn ? 'GUIDES' : 'GUIDE' },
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

        {/* Premium Liquid Aurora + Synchronized Reveal + Interactive Cursor Light-Sweep */}
        <div
          id="hero-title-wrap"
          className={`hero-title-wrap relative inline-block select-none ${
            titleWaiting ? 'hero-title-waiting' : 'hero-title-revealed'
          }`}
        >
          <span
            aria-hidden="true"
            className="hero-title-ambient pointer-events-none absolute -inset-x-8 -inset-y-4 rounded-full"
          />
          <h1
            id="hero-title-heading"
            className="hero-title-aurora font-space-grotesk relative text-5xl font-bold uppercase sm:text-6xl md:text-7xl lg:text-8xl"
          >
            SIMON KOLA
          </h1>
          <span
            aria-hidden="true"
            className="hero-title-sweep font-space-grotesk pointer-events-none absolute inset-0 text-5xl font-bold uppercase sm:text-6xl md:text-7xl lg:text-8xl"
          >
            SIMON KOLA
          </span>
        </div>

        <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-slate-300/90 sm:text-base">
          {isEn
            ? `${personalCount} curated personal roadmaps, ${coreCount} core engineering tracks, ${bpCount} best-practice guides, and a custom roadmap studio.`
            : `${personalCount} roadmap personali curate, ${coreCount} percorsi core selezionati, ${bpCount} guide di ingegneria e uno studio per creare mappe su misura.`}
        </p>

        <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-10">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col items-center">
              <span
                data-testid="hero-stat-value"
                className="font-space-grotesk gradient-text text-3xl font-extrabold leading-none tabular-nums sm:text-4xl"
              >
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
            id="hero-explore-btn"
            data-magnetic
            href={localizePath('/roadmaps', lang)}
            data-astro-prefetch="hover"
            className="btn-shimmer inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-violet-600 px-7 py-3 text-sm font-semibold text-white shadow-[0_12px_36px_rgba(139,92,246,0.38)] transition-all hover:-translate-y-0.5 hover:bg-violet-500 sm:w-auto"
          >
            <span>{isEn ? 'Explore Roadmaps' : 'Esplora Roadmaps'}</span>
            <ArrowRight className="h-4 w-4" />
          </a>

          <a
            id="hero-ai-btn"
            data-magnetic
            href={localizePath('/ai', lang)}
            data-astro-prefetch="hover"
            className="btn-shimmer inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.16] bg-white/[0.05] px-7 py-3 text-sm font-semibold text-slate-100 backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-cyan-400/55 hover:bg-white/[0.09] sm:w-auto"
          >
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <span>{isEn ? 'Create with AI' : 'Crea con AI'}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
