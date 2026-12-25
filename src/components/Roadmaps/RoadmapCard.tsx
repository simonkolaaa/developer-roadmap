import { useEffect, useState } from 'react';
import { BookOpen, ArrowRight } from 'lucide-react';
import { useIsMounted } from '../../hooks/use-is-mounted';
import { MarkFavorite } from '../FeaturedItems/MarkFavorite';
import { localizePath, t, type Lang } from '../../i18n/ui';

export interface RoadmapCardItem {
  slug: string;
  title: string;
  link: string;
  type: 'role' | 'skill' | 'best-practice';
  source?: 'personal' | 'community' | 'ai' | 'custom';
  topicCount?: number;
}

type RoadmapCardProps = {
  roadmap: RoadmapCardItem;
  lang: Lang;
};

export function RoadmapCard({ roadmap, lang }: RoadmapCardProps) {
  const isMounted = useIsMounted();
  const href = localizePath(roadmap.link, lang);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (!roadmap.topicCount || roadmap.topicCount <= 0) return;
    try {
      const raw = localStorage.getItem(`dev-roadmaps-progress:${roadmap.slug}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, string>;
      const done = Object.values(parsed).filter((v) => v === 'done').length;
      setPct(Math.min(100, Math.round((done / roadmap.topicCount) * 100)));
    } catch {
      setPct(0);
    }
  }, [roadmap.slug, roadmap.topicCount]);

  return (
    <a
      href={href}
      data-astro-prefetch="hover"
      className="surface-card group relative flex min-h-[108px] cursor-pointer flex-col justify-between p-4 text-left hover:-translate-y-0.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
              {roadmap.type === 'role'
                ? t(lang, 'roadmaps.role')
                : roadmap.type === 'best-practice'
                  ? t(lang, 'roadmaps.bestPractice')
                  : t(lang, 'roadmaps.skill')}
            </span>
            {roadmap.source === 'personal' && (
              <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 font-mono text-[8px] font-semibold text-cyan-300 uppercase">
                {t(lang, 'roadmaps.personal')}
              </span>
            )}
          </div>
          <span className="font-space-grotesk block text-sm font-bold leading-snug text-slate-100 transition-colors group-hover:text-white sm:text-base">
            {roadmap.title}
          </span>
        </div>

        <div className="shrink-0">
          {isMounted && (
            <MarkFavorite
              resourceId={roadmap.slug}
              resourceType={
                roadmap.type === 'best-practice' ? 'best-practice' : 'roadmap'
              }
              className="flex min-h-[36px] min-w-[36px] items-center justify-center text-slate-400 hover:text-cyan-300 data-[is-favorite=true]:opacity-100"
            />
          )}
        </div>
      </div>

      <div className="mt-3 border-t border-white/[0.06] pt-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1 font-mono text-slate-400">
            <BookOpen className="h-3 w-3 text-violet-400" />
            {roadmap.topicCount ?? 0} {t(lang, 'roadmaps.topics')}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-cyan-300">
            {pct > 0 ? `${pct}%` : ''}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>

        {pct > 0 && (
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>
    </a>
  );
}
