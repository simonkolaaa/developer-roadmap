import { useEffect, useState } from 'react';
import { ArrowUpRight, Layers, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { CustomRoadmapPayload } from '../lib/roadmap-schema';
import {
  deleteCustomRoadmap,
  listCustomRoadmaps,
} from '../lib/custom-roadmaps';
import { localizePath, t, type Lang } from '../i18n/ui';

export function MyRoadmapsList({ lang = 'it' }: { lang?: Lang }) {
  const [roadmaps, setRoadmaps] = useState<CustomRoadmapPayload[]>([]);

  const reload = () => {
    setRoadmaps(listCustomRoadmaps());
  };

  useEffect(() => {
    reload();
    const handler = () => reload();
    window.addEventListener('dev-roadmaps-custom-updated', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener('dev-roadmaps-custom-updated', handler);
      window.removeEventListener('storage', handler);
    };
  }, []);

  if (roadmaps.length === 0) return null;

  return (
    <section className="py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <span className="font-mono text-[10px] font-bold tracking-[0.25em] text-lime-300 uppercase">
            // LOCAL VAULT
          </span>
          <h2 className="font-display mt-1 text-2xl font-black tracking-tight text-white uppercase sm:text-3xl">
            {t(lang, 'my.title')}
          </h2>
        </div>

        <a
          href={localizePath('/ai', lang)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 font-mono text-xs font-bold text-cyan-300 uppercase hover:border-cyan-400"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t(lang, 'home.createCta')}</span>
        </a>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {roadmaps.map((rm) => {
          const totalNodes = rm.tree.sections.reduce(
            (acc, s) => acc + s.topics.length,
            0,
          );
          return (
            <div
              key={rm.id}
              className="group relative flex flex-col justify-between rounded-2xl border border-white/10 bg-[#080814]/90 p-5 transition-all hover:border-purple-400/50"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/30 bg-purple-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-purple-300 uppercase">
                    <Sparkles className="h-3 w-3" />
                    {rm.frontmatter.source}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteCustomRoadmap(rm.id)}
                    aria-label={t(lang, 'my.delete')}
                    className="cursor-pointer rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <h3 className="font-display mb-1.5 text-lg font-bold text-white">
                  {rm.frontmatter.title[lang] || rm.frontmatter.title.it}
                </h3>
                <p className="line-clamp-2 text-xs text-zinc-400">
                  {rm.frontmatter.brief[lang] || rm.frontmatter.brief.it}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400">
                  <Layers className="h-3 w-3 text-cyan-400" />
                  {rm.tree.sections.length}s / {totalNodes}n
                </span>

                <a
                  href={`${localizePath('/my-roadmap', lang)}?id=${encodeURIComponent(rm.id)}`}
                  className="inline-flex items-center gap-1 font-mono text-xs font-bold text-cyan-300 hover:text-white"
                >
                  <span>{t(lang, 'my.open')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
