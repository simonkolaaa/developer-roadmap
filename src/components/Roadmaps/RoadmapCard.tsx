import { useIsMounted } from '../../hooks/use-is-mounted';
import { MarkFavorite } from '../FeaturedItems/MarkFavorite';
import { ArrowUpRight } from 'lucide-react';
import { localizePath, t, type Lang } from '../../i18n/ui';

export interface RoadmapCardItem {
  slug: string;
  title: string;
  link: string;
  type: 'role' | 'skill' | 'best-practice';
  source?: 'personal' | 'community' | 'ai' | 'custom';
}

type RoadmapCardProps = {
  roadmap: RoadmapCardItem;
  lang: Lang;
};

export function RoadmapCard({ roadmap, lang }: RoadmapCardProps) {
  const isMounted = useIsMounted();
  const href = localizePath(roadmap.link, lang);

  return (
    <a
      href={href}
      style={{ viewTransitionName: `roadmap-card-${roadmap.slug}` }}
      className="awwwards-list-item group relative flex cursor-pointer items-center justify-between overflow-hidden rounded-xl border border-white/8 bg-[#0A0A18] p-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-500/50 hover:bg-[#101028] hover:shadow-[0_0_25px_rgba(139,92,246,0.18)]"
    >
      <div className="absolute inset-y-0 left-0 w-0.5 bg-gradient-to-b from-violet-500 to-cyan-400 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <div className="flex flex-col gap-0.5 pr-3">
        <span className="font-semibold text-slate-200 transition-colors group-hover:text-white">
          {roadmap.title}
        </span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[9px] tracking-widest text-slate-500 uppercase group-hover:text-violet-400">
            {roadmap.type === 'role'
              ? `// ${t(lang, 'roadmaps.role')}`
              : roadmap.type === 'best-practice'
                ? `// ${t(lang, 'roadmaps.bestPractice')}`
                : `// ${t(lang, 'roadmaps.skill')}`}
          </span>
          {roadmap.source === 'personal' && (
            <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-1.5 py-0.5 font-mono text-[8px] font-bold text-cyan-300 uppercase">
              {t(lang, 'roadmaps.personal')}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {isMounted && (
          <div className="text-slate-500 transition-colors group-hover:text-violet-400">
            <MarkFavorite
              resourceId={roadmap.slug}
              resourceType={
                roadmap.type === 'best-practice' ? 'best-practice' : 'roadmap'
              }
              className="data-[is-favorite=true]:opacity-100"
            />
          </div>
        )}
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-slate-400 transition-all duration-300 group-hover:border-cyan-400/50 group-hover:bg-cyan-400/10 group-hover:text-cyan-300">
          <ArrowUpRight size={13} />
        </span>
      </div>
    </a>
  );
}
