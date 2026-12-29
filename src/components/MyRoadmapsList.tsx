import { useEffect, useState } from 'react';
import { ArrowUpRight, Layers, Plus, Trash2 } from 'lucide-react';
import type { CustomRoadmapPayload } from '../lib/roadmap-schema';
import {
  deleteCustomRoadmap,
  listCustomRoadmaps,
} from '../lib/custom-roadmaps';
import {
  canAccessMyMaps,
  getCurrentBrowserAuthUser,
  type AuthUserSummary,
} from '../lib/auth-access';
import { localizePath, t, type Lang } from '../i18n/ui';

export function MyRoadmapsList({ lang = 'it' }: { lang?: Lang }) {
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [roadmaps, setRoadmaps] = useState<CustomRoadmapPayload[]>([]);

  const reload = () => {
    setRoadmaps(listCustomRoadmaps());
  };

  useEffect(() => {
    const syncAuth = () => {
      const next = getCurrentBrowserAuthUser();
      setAuthUser(next);
      if (canAccessMyMaps(next)) reload();
    };
    syncAuth();
    const handler = () => reload();
    window.addEventListener('dev-roadmaps:auth-changed', syncAuth);
    window.addEventListener('dev-roadmaps-custom-updated', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener('dev-roadmaps:auth-changed', syncAuth);
      window.removeEventListener('dev-roadmaps-custom-updated', handler);
      window.removeEventListener('storage', handler);
    };
  }, []);

  if (!canAccessMyMaps(authUser) || roadmaps.length === 0) return null;

  return (
    <section className="py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <span className="font-mono text-[10px] font-semibold tracking-[0.22em] text-cyan-400 uppercase">
            // {lang === 'en' ? 'LOCAL ARCHIVE' : 'ARCHIVIO LOCALE'}
          </span>
          <h2 className="font-space-grotesk mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {t(lang, 'my.title')}
          </h2>
        </div>

        <a
          href={localizePath('/my-roadmap', lang)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-cyan-300 transition-colors hover:border-cyan-400/50 hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t(lang, 'my.open')}</span>
        </a>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {roadmaps.map((item) => (
          <div
            key={item.id}
            className="surface-card flex flex-col justify-between p-5"
          >
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-2.5 py-0.5 font-mono text-[9px] font-semibold text-violet-300 uppercase">
                  <Layers className="h-3 w-3" />
                  {item.frontmatter.source}
                </span>
                <button
                  type="button"
                  onClick={() => deleteCustomRoadmap(item.id)}
                  className="flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                  aria-label={t(lang, 'my.delete')}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <h3 className="font-space-grotesk text-base font-bold text-white">
                {item.frontmatter.title[lang] || item.frontmatter.title.it}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                {item.frontmatter.brief[lang] || item.frontmatter.brief.it}
              </p>
            </div>

            <div className="mt-4 border-t border-white/[0.06] pt-3">
              <a
                href={`${localizePath('/my-roadmap', lang)}?id=${encodeURIComponent(item.id)}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-white"
              >
                <span>{t(lang, 'my.open')}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
