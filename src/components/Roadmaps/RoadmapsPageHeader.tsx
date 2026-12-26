import { Sparkles } from 'lucide-react';
import { localizePath, t, type Lang } from '../../i18n/ui';

export function RoadmapsPageHeader({
  roadmapCount,
  bpCount,
  lang,
}: {
  roadmapCount: number;
  bpCount: number;
  lang: Lang;
}) {
  const isEn = lang === 'en';
  const kicker = isEn
    ? `Index · ${roadmapCount} Roadmaps · ${bpCount} Best Practices`
    : `Indice · ${roadmapCount} Roadmap · ${bpCount} Best Practices`;

  return (
    <header className="relative overflow-hidden border-b border-white/[0.08] bg-[#090A14] pt-32 pb-10 sm:pt-36 sm:pb-12">
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[640px] max-w-[90vw] -translate-x-1/2 rounded-full opacity-20 blur-[110px]"
        style={{ background: 'radial-gradient(circle, #8B5CF6 0%, #22D3EE 60%, transparent 100%)' }}
        aria-hidden="true"
      />

      <div className="container-lg relative z-10">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex items-center gap-2 font-mono text-[11px] text-slate-400"
        >
          <a href={localizePath('/', lang)} className="transition-colors hover:text-cyan-300">
            {t(lang, 'nav.home')}
          </a>
          <span className="text-slate-600">/</span>
          <span className="text-slate-200">{t(lang, 'nav.roadmaps')}</span>
        </nav>

        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.2em] text-violet-300 uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              <span>{kicker}</span>
            </div>
            <h1 className="font-space-grotesk text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl md:text-5xl">
              {isEn ? (
                <>
                  Roadmaps <span className="gradient-text">Archive</span>
                </>
              ) : (
                <>
                  Archivio <span className="gradient-text">Roadmaps</span>
                </>
              )}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              {t(lang, 'roadmaps.subtitle')}
            </p>
          </div>

          <a
            href={localizePath('/ai', lang)}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-full bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500"
          >
            <Sparkles className="h-4 w-4" />
            <span>{t(lang, 'home.createCta')}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
