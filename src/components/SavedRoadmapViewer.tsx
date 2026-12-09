import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Layers,
  Plus,
  Save,
  Share2,
  Trash2,
} from 'lucide-react';
import type { CustomRoadmapPayload } from '../lib/roadmap-schema';
import {
  decodeSharePayload,
  deleteCustomRoadmap,
  encodeSharePayload,
  exportRoadmapAsJson,
  getCustomRoadmap,
  listCustomRoadmaps,
  makeCustomId,
  saveCustomRoadmap,
} from '../lib/custom-roadmaps';
import { localizePath, t, type Lang } from '../i18n/ui';
import { RoadmapRenderer } from './Roadmap/RoadmapRenderer';

export function SavedRoadmapViewer({ lang = 'it' }: { lang?: Lang }) {
  const [savedList, setSavedList] = useState<CustomRoadmapPayload[]>([]);
  const [active, setActive] = useState<CustomRoadmapPayload | null>(null);
  const [isSharedPreview, setIsSharedPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  const loadFromBrowser = async () => {
    const all = listCustomRoadmaps();
    setSavedList(all);

    const hash = window.location.hash;
    if (hash.startsWith('#share=')) {
      const encoded = hash.slice('#share='.length);
      const decoded = await decodeSharePayload(encoded);
      if (decoded) {
        setActive(decoded);
        setIsSharedPreview(true);
        return;
      }
    }

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (id) {
      const found = getCustomRoadmap(id);
      if (found) {
        setActive(found);
        setIsSharedPreview(false);
        return;
      }
    }

    setActive(all[0] ?? null);
    setIsSharedPreview(false);
  };

  useEffect(() => {
    loadFromBrowser();
    const onHash = () => loadFromBrowser();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const handleSaveShared = () => {
    if (!active) return;
    const saved = saveCustomRoadmap({
      ...active,
      id: makeCustomId(),
    });
    setActive(saved);
    setIsSharedPreview(false);
    setSavedList(listCustomRoadmaps());
    setSavedOk(true);
    setTimeout(() => setSavedOk(false), 2000);
  };

  const handleCopyShare = async () => {
    if (!active) return;
    const encoded = await encodeSharePayload(active);
    const url = `${window.location.origin}${localizePath('/my-roadmap', lang)}#share=${encoded}`;
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = () => {
    if (!active) return;
    const blob = new Blob([exportRoadmapAsJson(active)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${active.slug || 'custom-roadmap'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = (id: string) => {
    deleteCustomRoadmap(id);
    const remaining = listCustomRoadmaps();
    setSavedList(remaining);
    if (active?.id === id) {
      setActive(remaining[0] ?? null);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="font-mono text-[10px] font-bold tracking-[0.25em] text-cyan-400 uppercase">
            // LOCAL STUDIO ARCHIVE
          </span>
          <h1 className="font-display mt-1 text-3xl font-black tracking-tight text-white uppercase sm:text-5xl">
            {t(lang, 'my.title')}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">{t(lang, 'my.subtitle')}</p>
        </div>

        <a
          href={localizePath('/ai', lang)}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-5 py-2.5 font-mono text-xs font-bold tracking-wider text-white uppercase"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t(lang, 'home.createCta')}</span>
        </a>
      </div>

      {savedList.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {savedList.map((item) => (
            <div
              key={item.id}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold ${
                active?.id === item.id
                  ? 'border-cyan-400/60 bg-cyan-400/15 text-white'
                  : 'border-white/10 bg-white/5 text-zinc-300 hover:border-white/30'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActive(item);
                  setIsSharedPreview(false);
                }}
                className="cursor-pointer"
              >
                {item.frontmatter.title[lang] || item.frontmatter.title.it}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(item.id)}
                className="cursor-pointer text-zinc-500 hover:text-rose-400"
                title={t(lang, 'my.delete')}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {!active ? (
        <div className="rounded-3xl border border-white/10 bg-[#080814] p-12 text-center">
          <Layers className="mx-auto mb-3 h-8 w-8 text-purple-400" />
          <p className="mb-6 text-base text-zinc-300">{t(lang, 'my.empty')}</p>
          <a
            href={localizePath('/ai', lang)}
            className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-6 py-3 font-mono text-xs font-bold text-cyan-200 uppercase hover:bg-cyan-400/25"
          >
            {t(lang, 'my.createFirst')} →
          </a>
        </div>
      ) : (
        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#080814] p-5">
            <div>
              <h2 className="font-display text-2xl font-black text-white">
                {active.frontmatter.title[lang] || active.frontmatter.title.it}
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                {active.frontmatter.brief[lang] || active.frontmatter.brief.it}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSharedPreview && (
                <button
                  type="button"
                  onClick={handleSaveShared}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-lime-400 px-4 py-2 font-mono text-xs font-bold text-black"
                >
                  {savedOk ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                  <span>{savedOk ? t(lang, 'gen.saved') : t(lang, 'gen.save')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyShare}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 font-mono text-xs text-zinc-200 hover:border-cyan-400"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-lime-400" /> : <Share2 className="h-3.5 w-3.5" />}
                <span>{copied ? t(lang, 'gen.linkCopied') : t(lang, 'gen.shareLink')}</span>
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 font-mono text-xs text-zinc-200 hover:border-purple-400"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t(lang, 'gen.exportJson')}</span>
              </button>
            </div>
          </div>

          <RoadmapRenderer
            slug={`custom-${active.id}`}
            roadmapTitle={active.frontmatter.title[lang] || active.frontmatter.title.it}
            tree={active.tree}
            content={active.content}
            lang={lang}
          />
        </div>
      )}
    </div>
  );
}
