import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, ChevronUp, Layers } from 'lucide-react';
import type { RoadmapSummary } from '../../lib/roadmaps';
import { localizePath, t, translateGroup, type Lang } from '../../i18n/ui';

export interface SliderRoadmapItem {
  slug: string;
  title: string;
  description: string;
  tag: string;
  topicCount: number;
  moduleTitles: string[];
}

interface RoadmapsSliderProps {
  items: SliderRoadmapItem[];
  totalCount: number;
  lang: Lang;
}

function readProgressPct(slug: string, total: number): number {
  if (typeof window === 'undefined' || total <= 0) return 0;
  try {
    const raw = localStorage.getItem(`dev-roadmaps-progress:${slug}`);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as Record<string, string>;
    const done = Object.values(parsed).filter((v) => v === 'done').length;
    return Math.min(100, Math.round((done / total) * 100));
  } catch {
    return 0;
  }
}

export const RoadmapsSlider: React.FC<RoadmapsSliderProps> = ({
  items,
  totalCount,
  lang,
}) => {
  const [showAll, setShowAll] = useState(false);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});
  const isEn = lang === 'en';

  useEffect(() => {
    const next: Record<string, number> = {};
    for (const item of items) {
      next[item.slug] = readProgressPct(item.slug, item.topicCount);
    }
    setProgressMap(next);
  }, [items]);

  const visibleItems = showAll ? items : items.slice(0, 6);

  return (
    <section
      id="percorsi-personali"
      className="relative w-full border-b border-white/[0.08] bg-[#090A14] py-14 md:py-16"
    >
      <div className="container">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <span className="font-mono text-[10px] font-semibold tracking-[0.22em] text-violet-400 uppercase">
              // 01 · {isEn ? 'PERSONAL TRACKS' : 'PERCORSI PERSONALI'}
            </span>
            <h2 className="font-space-grotesk mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {isEn ? 'Personal Learning' : 'Percorsi'}{' '}
              <span className="gradient-text">
                {isEn ? 'Paths' : 'Personali'}
              </span>
            </h2>
          </div>

          <a
            href={localizePath('/roadmaps', lang)}
            data-astro-prefetch="hover"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.03] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/45 hover:text-white"
          >
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            <span>
              {t(lang, 'roadmaps.all')} ({totalCount})
            </span>
          </a>
        </div>

        {/* Compact 3x2 responsive grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((roadmap, i) => {
            const pct = progressMap[roadmap.slug] ?? 0;
            return (
              <a
                key={roadmap.slug}
                href={localizePath(`/${roadmap.slug}`, lang)}
                data-astro-prefetch="hover"
                className="surface-card group flex flex-col justify-between p-5 hover:-translate-y-0.5"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-violet-400 tabular-nums">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-cyan-300 uppercase">
                      {t(lang, 'roadmaps.personal')}
                    </span>
                  </div>

                  <h3 className="font-space-grotesk text-base font-bold tracking-tight text-white transition-colors group-hover:text-cyan-300 sm:text-lg">
                    {roadmap.title}
                  </h3>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {roadmap.description}
                  </p>
                </div>

                <div className="mt-4 border-t border-white/[0.06] pt-3.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-mono text-slate-400">
                      <BookOpen className="h-3.5 w-3.5 text-violet-400" />
                      {roadmap.topicCount} {t(lang, 'roadmaps.topics')}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-cyan-300">
                      {pct > 0 ? `${pct}%` : ''}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>

                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </a>
            );
          })}
        </div>

        {items.length > 6 && (
          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.03] px-5 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-violet-400/50 hover:text-white"
            >
              {showAll ? (
                <>
                  <span>{isEn ? 'Show fewer' : 'Mostra meno'}</span>
                  <ChevronUp className="h-4 w-4" />
                </>
              ) : (
                <>
                  <span>
                    {isEn
                      ? `Show all ${items.length} personal paths`
                      : `Mostra tutti i ${items.length} percorsi`}
                  </span>
                  <ChevronDown className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        )}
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
      topicCount: r.topicCount,
      moduleTitles:
        r.frontmatter.otherGroups.length > 0
          ? [
              translateGroup(r.frontmatter.group, lang),
              ...r.frontmatter.otherGroups.map((g) => translateGroup(g, lang)),
            ]
          : [translateGroup(r.frontmatter.group, lang)],
    }));
}
