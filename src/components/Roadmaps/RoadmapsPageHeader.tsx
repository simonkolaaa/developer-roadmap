import { Sparkles, Terminal } from 'lucide-react';
import { localizePath, t, type Lang } from '../../i18n/ui';

export function RoadmapsPageHeader({
  totalCount,
  lang,
}: {
  totalCount: number;
  lang: Lang;
}) {
  return (
    <div className="relative overflow-hidden border-b border-violet-500/15 bg-[#0D0D1F] pt-28 pb-16 sm:pt-36 sm:pb-20">
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[340px] w-[860px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-600/15 blur-[130px]" />
      <div className="pointer-events-none absolute top-0 right-1/4 h-[240px] w-[400px] rounded-full bg-cyan-500/10 blur-[110px]" />

      <div className="relative z-10 mx-auto max-w-[1400px] px-4 sm:px-8">
        <div className="flex flex-col items-start gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 font-mono text-[10px] tracking-[0.3em] text-violet-300 uppercase">
              <Terminal size={12} className="text-cyan-400" />
              <span>INDEX // {totalCount} INTERACTIVE BLUEPRINTS</span>
            </div>
            <h1 className="font-display text-4xl font-black leading-[0.95] tracking-tighter text-white uppercase sm:text-6xl md:text-7xl">
              {t(lang, 'roadmaps.title')}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
              {t(lang, 'roadmaps.subtitle')}
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-4">
            <a
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-cyan-600 px-7 py-3.5 font-mono text-xs font-bold tracking-[0.2em] text-white uppercase transition-all hover:scale-[1.02] hover:shadow-[0_0_35px_rgba(139,92,246,0.45)]"
              href={localizePath('/ai', lang)}
            >
              <Sparkles size={14} />
              <span>{t(lang, 'home.createCta')}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
