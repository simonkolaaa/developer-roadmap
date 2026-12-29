import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  Cloud,
  Download,
  FileJson2,
  Layers,
  Lock,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { CustomRoadmapPayload } from '../lib/roadmap-schema';
import {
  createBlankCustomRoadmap,
  decodeSharePayload,
  deleteCustomRoadmap,
  exportRoadmapAsJson,
  getCustomRoadmap,
  listCustomRoadmaps,
  makeCustomId,
  saveCustomRoadmap,
} from '../lib/custom-roadmaps';
import {
  canAccessMyMaps,
  getCurrentBrowserAuthUser,
  requestAuthModal,
  type AuthUserSummary,
} from '../lib/auth-access';
import { localizePath, t, type Lang } from '../i18n/ui';
import { RoadmapRenderer } from './Roadmap/RoadmapRenderer';

export interface CatalogBookmarkMeta {
  slug: string;
  titleIt: string;
  titleEn: string;
  type: 'roadmap' | 'best-practice';
  href: string;
}

export function SavedRoadmapViewer({
  lang = 'it',
  catalogItems = [],
}: {
  lang?: Lang;
  catalogItems?: CatalogBookmarkMeta[];
}) {
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [savedList, setSavedList] = useState<CustomRoadmapPayload[]>([]);
  const [bookmarks, setBookmarks] = useState<CatalogBookmarkMeta[]>([]);
  const [active, setActive] = useState<CustomRoadmapPayload | null>(null);
  const [isSharedPreview, setIsSharedPreview] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const isEn = lang === 'en';
  const hasAccess = canAccessMyMaps(authUser);

  const loadBookmarks = () => {
    if (typeof window === 'undefined') return;
    const found: CatalogBookmarkMeta[] = [];
    for (const item of catalogItems) {
      const key = `${item.type}-${item.slug}-favorite`;
      if (localStorage.getItem(key) === '1') {
        found.push(item);
      }
    }
    setBookmarks(found);
  };

  const loadFromBrowser = async () => {
    const all = listCustomRoadmaps();
    setSavedList(all);
    loadBookmarks();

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
    const syncAuth = () => {
      const next = getCurrentBrowserAuthUser();
      setAuthUser(next);
      if (canAccessMyMaps(next)) {
        loadFromBrowser();
      }
    };

    syncAuth();

    const onHash = () => {
      if (canAccessMyMaps(getCurrentBrowserAuthUser())) {
        loadFromBrowser();
      }
    };
    const onFav = () => {
      if (canAccessMyMaps(getCurrentBrowserAuthUser())) {
        loadBookmarks();
      }
    };
    const onCustom = () => {
      if (canAccessMyMaps(getCurrentBrowserAuthUser())) {
        loadFromBrowser();
      }
    };

    window.addEventListener('dev-roadmaps:auth-changed', syncAuth);
    window.addEventListener('dev-roadmaps-custom-updated', onCustom);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('refresh-favorites', onFav);
    window.addEventListener('mark-favorite', onFav);
    window.addEventListener('storage', onFav);
    return () => {
      window.removeEventListener('dev-roadmaps:auth-changed', syncAuth);
      window.removeEventListener('dev-roadmaps-custom-updated', onCustom);
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('refresh-favorites', onFav);
      window.removeEventListener('mark-favorite', onFav);
      window.removeEventListener('storage', onFav);
    };
  }, []);

  if (!hasAccess) {
    return (
      <div className="container">
        <div
          data-testid="my-maps-auth-gate"
          className="surface-card relative mx-auto max-w-3xl overflow-hidden rounded-3xl border border-violet-400/25 bg-gradient-to-br from-[#121029]/95 via-[#0D1020]/95 to-[#091521]/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.6)] sm:p-10"
        >
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-cyan-400 to-violet-500"
            aria-hidden="true"
          />

          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/35 bg-violet-500/15 text-violet-200 shadow-[0_0_30px_rgba(139,92,246,0.28)]">
              <Lock className="h-6 w-6" />
            </div>

            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.2em] text-cyan-300 uppercase">
              {t(lang, 'my.lockedBadge')}
            </span>

            <h2 className="font-space-grotesk text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {t(lang, 'my.lockedTitle')}
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {t(lang, 'my.lockedSubtitle')}
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left">
              <Sparkles className="mb-2.5 h-4 w-4 text-violet-300" />
              <p className="text-xs leading-relaxed text-slate-200">
                {t(lang, 'my.lockedFeature1')}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left">
              <Cloud className="mb-2.5 h-4 w-4 text-cyan-300" />
              <p className="text-xs leading-relaxed text-slate-200">
                {t(lang, 'my.lockedFeature2')}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left">
              <FileJson2 className="mb-2.5 h-4 w-4 text-emerald-300" />
              <p className="text-xs leading-relaxed text-slate-200">
                {t(lang, 'my.lockedFeature3')}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              data-testid="my-maps-auth-cta"
              onClick={() =>
                requestAuthModal({
                  mode: 'signin',
                  reason: t(lang, 'my.createLoginReason'),
                })
              }
              className="btn-shimmer inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-7 py-3 text-sm font-semibold text-white shadow-[0_14px_40px_rgba(139,92,246,0.35)] transition-transform hover:-translate-y-0.5 sm:w-auto"
            >
              <Lock className="h-4 w-4" />
              <span>{t(lang, 'my.lockedCta')}</span>
            </button>

            <a
              href={localizePath('/roadmaps', lang)}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-6 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-white sm:w-auto"
            >
              <span>{t(lang, 'roadmaps.all')}</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  const removeBookmark = (item: CatalogBookmarkMeta) => {
    const key = `${item.type}-${item.slug}-favorite`;
    try {
      localStorage.setItem(key, '0');
    } catch {}
    window.dispatchEvent(
      new CustomEvent('mark-favorite', {
        detail: {
          resourceId: item.slug,
          resourceType: item.type,
          isFavorite: false,
        },
      }),
    );
    loadBookmarks();
  };

  const handleCreateQuickBlank = () => {
    const blank = createBlankCustomRoadmap(
      isEn ? 'New Custom Roadmap' : 'Nuova Roadmap Personale',
      'New Custom Roadmap',
      makeCustomId(),
    );
    const saved = saveCustomRoadmap(blank);
    setSavedList(listCustomRoadmaps());
    setActive(saved);
    setIsSharedPreview(false);
  };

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
    <div className="container space-y-10" data-testid="my-maps-unlocked">
      {/* Custom maps toolbar when user has saved maps */}
      {savedList.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div className="flex flex-wrap gap-2">
            {savedList.map((item) => (
              <div
                key={item.id}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                  active?.id === item.id
                    ? 'border-cyan-400/50 bg-cyan-400/15 text-white'
                    : 'border-white/[0.1] bg-white/[0.03] text-slate-300 hover:border-white/25'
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
                  className="cursor-pointer text-slate-400 hover:text-rose-300"
                  title={t(lang, 'my.delete')}
                  aria-label={t(lang, 'my.delete')}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCreateQuickBlank}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t(lang, 'my.newMap')}</span>
            </button>
            <a
              href={localizePath('/ai', lang)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-violet-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t(lang, 'home.createCta')}</span>
            </a>
          </div>
        </div>
      )}

      {/* Active custom map OR single clean empty-state CTA */}
      {!active ? (
        <div className="surface-card p-10 text-center sm:p-14">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-500/25 bg-violet-500/10 text-violet-300">
            <Layers className="h-6 w-6" />
          </div>
          <p className="mb-6 text-base text-slate-300">{t(lang, 'my.empty')}</p>
          <a
            href={localizePath('/ai', lang)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-500"
          >
            <Plus className="h-4 w-4" />
            <span>{t(lang, 'my.createFirst')}</span>
          </a>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 className="font-space-grotesk text-xl font-bold text-white sm:text-2xl">
                {active.frontmatter.title[lang] || active.frontmatter.title.it}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {active.frontmatter.brief[lang] || active.frontmatter.brief.it}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSharedPreview && (
                <button
                  type="button"
                  onClick={handleSaveShared}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                >
                  {savedOk ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                  <span>{savedOk ? t(lang, 'gen.saved') : t(lang, 'gen.save')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-violet-400/50 hover:text-white"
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

      {/* Bookmarks section */}
      <div className="border-t border-white/[0.08] pt-8" data-testid="saved-bookmarks-section">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Bookmark className="h-5 w-5 text-cyan-400" />
            <h2 className="font-space-grotesk text-xl font-bold text-white sm:text-2xl">
              {t(lang, 'my.bookmarksTitle')}
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {bookmarks.length}
          </span>
        </div>

        {bookmarks.length === 0 ? (
          <div className="surface-card p-6 text-sm text-slate-400">
            {t(lang, 'my.bookmarksEmpty')}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {bookmarks.map((bm) => (
              <div
                key={`${bm.type}-${bm.slug}`}
                className="surface-card flex items-center justify-between gap-3 p-4"
              >
                <a
                  href={localizePath(bm.href, lang)}
                  className="group min-w-0 flex-1"
                >
                  <span className="font-mono text-[9px] font-semibold tracking-wider text-violet-300 uppercase">
                    {bm.type === 'best-practice'
                      ? t(lang, 'roadmaps.bestPractice')
                      : 'Roadmap'}
                  </span>
                  <span className="font-space-grotesk mt-0.5 block truncate text-sm font-bold text-white group-hover:text-cyan-300">
                    {isEn ? bm.titleEn : bm.titleIt}
                  </span>
                </a>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => removeBookmark(bm)}
                    aria-label={t(lang, 'my.delete')}
                    className="flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <a
                    href={localizePath(bm.href, lang)}
                    aria-label={t(lang, 'my.open')}
                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-cyan-300 hover:bg-cyan-400/10"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
