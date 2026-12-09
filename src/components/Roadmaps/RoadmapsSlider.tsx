import React, { useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import type { RoadmapSummary } from '../../lib/roadmaps';
import { localizePath, t, translateGroup, type Lang } from '../../i18n/ui';

export interface SliderRoadmapItem {
  slug: string;
  title: string;
  description: string;
  tag: string;
  moduleTitles: string[];
}

interface RoadmapsSliderProps {
  items: SliderRoadmapItem[];
  totalCount: number;
  lang: Lang;
}

export const RoadmapsSlider: React.FC<RoadmapsSliderProps> = ({
  items,
  totalCount,
  lang,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const isEn = lang === 'en';

  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = containerRef.current;
    const total = scrollWidth - clientWidth;
    if (total <= 0) return;
    setScrollProgress(scrollLeft / total);
  };

  const scroll = (dir: 'left' | 'right') => {
    if (!containerRef.current) return;
    const delta = containerRef.current.clientWidth * 0.72;
    containerRef.current.scrollBy({
      left: dir === 'left' ? -delta : delta,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="roadmaps"
      className="relative w-full py-16 md:py-20"
      style={{
        background: 'var(--color-bg)',
        borderTop: '1px solid rgba(139,92,246,0.1)',
      }}
    >
      <div className="container">
        {/* Section Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-violet-500/15 pb-5">
          <div>
            <span className="font-mono text-[10px] tracking-[0.28em] text-violet-400 uppercase">
              // 02 . {isEn ? 'PERSONAL TRACKS' : 'PERCORSI PERSONALI'}
            </span>
            <h2 className="font-space-grotesk mt-2 text-2xl font-bold tracking-tight text-slate-100 sm:text-3xl">
              {isEn ? 'Explore Personal Roadmaps' : 'Esplora i Percorsi Personali'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={localizePath('/roadmaps', lang)}
              className="hidden items-center gap-1.5 rounded-full border border-violet-500/25 bg-[#12122A] px-4 py-2 font-mono text-[11px] font-semibold text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-white sm:inline-flex"
            >
              <Layers className="h-3.5 w-3.5 text-cyan-400" />
              <span>
                {t(lang, 'roadmaps.all')} ({totalCount})
              </span>
            </a>

            <button
              type="button"
              onClick={() => scroll('left')}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-violet-500/20 bg-[#12122A] text-slate-300 transition-colors hover:border-violet-400/50 hover:text-white"
              aria-label={isEn ? 'Previous' : 'Precedente'}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-violet-500/20 bg-[#12122A] text-slate-300 transition-colors hover:border-violet-400/50 hover:text-white"
              aria-label={isEn ? 'Next' : 'Successivo'}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Horizontal Snap Slider (Lightweight pure CSS cards) */}
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="no-scrollbar flex w-full snap-x snap-mandatory gap-5 overflow-x-auto pt-2 pb-6 scroll-smooth"
        >
          {items.map((roadmap, i) => (
            <a
              key={roadmap.slug}
              href={localizePath(`/${roadmap.slug}`, lang)}
              className="group relative flex h-[320px] w-[285px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl border border-violet-500/15 bg-[#12122A] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/45 hover:bg-[#161634] hover:shadow-[0_14px_35px_rgba(139,92,246,0.16)]"
            >
              {/* Top subtle gradient edge */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-violet-400/40 to-transparent opacity-60 transition-opacity group-hover:opacity-100" />

              <div>
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-violet-400">
                    // {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="rounded-full border border-violet-500/25 bg-violet-500/10 px-2.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-violet-300 uppercase">
                    {roadmap.tag}
                  </span>
                </div>

                <h3 className="font-space-grotesk text-lg font-bold tracking-tight text-slate-100 transition-colors group-hover:text-cyan-300">
                  {roadmap.title}
                </h3>
              </div>

              <p className="line-clamp-3 text-xs leading-relaxed text-slate-400">
                {roadmap.description}
              </p>

              <div className="flex items-center justify-between border-t border-violet-500/10 pt-4">
                <span className="truncate font-mono text-[10px] text-slate-400 uppercase">
                  {roadmap.moduleTitles[0] || 'IT_notes'}
                </span>

                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-violet-500/20 bg-white/[0.03] text-slate-300 transition-all duration-300 group-hover:border-cyan-400/50 group-hover:bg-cyan-400/15 group-hover:text-cyan-300">
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                </span>
              </div>
            </a>
          ))}
        </div>

        {/* Scroll Progress Bar */}
        <div className="mt-2 flex flex-col items-center gap-2">
          <div className="h-[2px] w-full max-w-xs overflow-hidden rounded-full bg-violet-500/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-150"
              style={{ width: `${Math.max(scrollProgress * 100, 8)}%` }}
            />
          </div>
          <span className="font-mono text-[9px] tracking-widest text-slate-500 uppercase">
            {isEn ? 'SCROLL TO EXPLORE' : 'SCORRI PER ESPLORARE'}
          </span>
        </div>
      </div>
    </section>
  );
};

export function buildSliderItems(
  roadmaps: RoadmapSummary[],
  lang: Lang,
): SliderRoadmapItem[] {
  return roadmaps
    .filter((r) => r.frontmatter.source === 'personal')
    .map((r) => ({
      slug: r.slug,
      title: r.frontmatter.title[lang],
      description: r.frontmatter.brief[lang],
      tag:
        r.frontmatter.type === 'role'
          ? t(lang, 'roadmaps.role')
          : t(lang, 'roadmaps.skill'),
      moduleTitles:
        r.frontmatter.otherGroups.length > 0
          ? [
              translateGroup(r.frontmatter.group, lang),
              ...r.frontmatter.otherGroups.map((g) => translateGroup(g, lang)),
            ]
          : [translateGroup(r.frontmatter.group, lang)],
    }));
}
