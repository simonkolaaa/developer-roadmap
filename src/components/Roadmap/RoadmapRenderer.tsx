import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ReactMarkdown from 'react-markdown';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileCode2,
  FolderGit2,
  Globe,
  Layers,
  List,
  MessageSquare,
  RotateCcw,
  SkipForward,
  Video,
  X,
} from 'lucide-react';
import type {
  RoadmapChildTopic,
  RoadmapContentMap,
  RoadmapTopic,
  RoadmapTree,
  TopicLinkKind,
} from '../../lib/roadmap-schema';
import { t, type Lang } from '../../i18n/ui';
import { getTopicPersonalTip } from '../../data/personal-notes';
import { RoadmapFlowCanvas } from './RoadmapFlowCanvas';

const LazyMermaidRenderer = React.lazy(() =>
  import('../MermaidRenderer').then((m) => ({ default: m.MermaidRenderer })),
);

export type NodeStatus = 'done' | 'learning' | 'skip';

export interface RoadmapRendererProps {
  slug: string;
  roadmapTitle: string;
  tree: RoadmapTree;
  content?: Partial<RoadmapContentMap>;
  contentUrl?: string;
  diagramTopicIds?: string[];
  projectsCount?: number;
  projectsHref?: string;
  lang: Lang;
  basePath?: string;
}

interface SelectedNodeState {
  id: string;
  title: string;
  optional?: boolean;
  sectionTitle: string;
  children: RoadmapChildTopic[];
  parentTopic?: RoadmapTopic;
}

const contentCache = new Map<string, Partial<RoadmapContentMap>>();

const LINK_KIND_ICONS: Record<TopicLinkKind, React.ReactNode> = {
  doc: <BookOpen className="h-3.5 w-3.5 text-cyan-400" />,
  wiki: <Globe className="h-3.5 w-3.5 text-violet-400" />,
  forum: <MessageSquare className="h-3.5 w-3.5 text-amber-400" />,
  video: <Video className="h-3.5 w-3.5 text-emerald-400" />,
};

export function RoadmapRenderer({
  slug,
  roadmapTitle,
  tree,
  content: initialContent,
  contentUrl,
  diagramTopicIds = [],
  projectsCount = 0,
  projectsHref,
  lang,
  basePath = '',
}: RoadmapRendererProps) {
  const storageKey = `dev-roadmaps-progress:${slug}`;
  const [progress, setProgress] = useState<Record<string, NodeStatus>>({});
  const [selected, setSelected] = useState<SelectedNodeState | null>(null);
  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [hydrated, setHydrated] = useState(false);
  const [obsidianEnabled, setObsidianEnabled] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [donePulse, setDonePulse] = useState(false);
  const [loadedContent, setLoadedContent] = useState<
    Partial<RoadmapContentMap> | undefined
  >(() =>
    initialContent ?? (contentUrl ? contentCache.get(contentUrl) : undefined),
  );
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const fetchingRef = useRef(false);

  const activeContent = initialContent ?? loadedContent;

  const ensureContentLoaded = useCallback(async () => {
    if (initialContent || !contentUrl) return;
    if (contentCache.has(contentUrl)) {
      setLoadedContent(contentCache.get(contentUrl));
      return;
    }
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setIsLoadingContent(true);
    try {
      const res = await fetch(contentUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const map = (json?.content ?? json) as Partial<RoadmapContentMap>;
      contentCache.set(contentUrl, map);
      setLoadedContent(map);
    } catch {
      // keep drawer graceful with fallback title
    } finally {
      fetchingRef.current = false;
      setIsLoadingContent(false);
    }
  }, [initialContent, contentUrl]);

  useEffect(() => {
    setHydrated(true);
    if (window.innerWidth < 768) {
      setViewMode('list');
    }
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('obsidian') === '1') {
        localStorage.setItem('dev-roadmaps-obsidian', '1');
      } else if (params.get('obsidian') === '0') {
        localStorage.removeItem('dev-roadmaps-obsidian');
      }
      setObsidianEnabled(localStorage.getItem('dev-roadmaps-obsidian') === '1');
    } catch {
      setObsidianEnabled(false);
    }
  }, []);

  // Idle prefetch of single-language content JSON so node clicks feel instant
  useEffect(() => {
    if (initialContent || !contentUrl || contentCache.has(contentUrl)) return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => {
        ensureContentLoaded();
      }, { timeout: 2500 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => {
      ensureContentLoaded();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [initialContent, contentUrl, ensureContentLoaded]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setProgress(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  // Lock background scroll while side drawer is open
  useEffect(() => {
    if (!selected) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [selected]);

  const setNodeStatus = useCallback(
    (nodeId: string, status: NodeStatus | null) => {
      if (status === 'done') {
        setDonePulse(false);
        window.requestAnimationFrame(() => {
          setDonePulse(true);
          window.setTimeout(() => setDonePulse(false), 420);
        });
      }
      setProgress((prev) => {
        const next = { ...prev };
        if (status === null) {
          delete next[nodeId];
        } else {
          next[nodeId] = status;
        }
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [storageKey],
  );

  const syncTopicQueryParam = useCallback((topicId: string | null) => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (topicId) url.searchParams.set('topic', topicId);
      else url.searchParams.delete('topic');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors
    }
  }, []);

  const openTopic = useCallback(
    (topic: RoadmapTopic, sectionTitle: string) => {
      ensureContentLoaded();
      setSelected({
        id: topic.id,
        title: topic.title[lang] || topic.title.it || topic.title.en,
        optional: topic.optional,
        sectionTitle,
        children: topic.children ?? [],
      });
      syncTopicQueryParam(topic.id);
    },
    [lang, ensureContentLoaded, syncTopicQueryParam],
  );

  const openSubtopic = useCallback(
    (
      child: RoadmapChildTopic,
      sectionTitle: string,
      parentTopic: RoadmapTopic,
    ) => {
      ensureContentLoaded();
      setSelected({
        id: child.id,
        title: child.title[lang] || child.title.it || child.title.en,
        optional: child.optional,
        sectionTitle,
        children: [],
        parentTopic,
      });
      syncTopicQueryParam(child.id);
    },
    [lang, ensureContentLoaded, syncTopicQueryParam],
  );

  const closeDrawer = useCallback(() => {
    setSelected(null);
    syncTopicQueryParam(null);
  }, [syncTopicQueryParam]);

  // Close drawer on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeDrawer]);

  // Deep-link support: open drawer automatically when ?topic=<id> is present
  useEffect(() => {
    const openFromQuery = () => {
      const targetId = new URLSearchParams(window.location.search).get('topic');
      if (!targetId) return;
      for (const sec of tree.sections) {
        const secTitle = sec.title[lang] || sec.title.it || sec.title.en;
        for (const top of sec.topics) {
          if (top.id === targetId) {
            ensureContentLoaded();
            setSelected({
              id: top.id,
              title: top.title[lang] || top.title.it || top.title.en,
              optional: top.optional,
              sectionTitle: secTitle,
              children: top.children ?? [],
            });
            return;
          }
          const child = top.children?.find((c) => c.id === targetId);
          if (child) {
            ensureContentLoaded();
            setSelected({
              id: child.id,
              title: child.title[lang] || child.title.it || child.title.en,
              optional: child.optional,
              sectionTitle: secTitle,
              children: [],
              parentTopic: top,
            });
            return;
          }
        }
      }
    };
    openFromQuery();
    document.addEventListener('astro:page-load', openFromQuery);
    return () => document.removeEventListener('astro:page-load', openFromQuery);
  }, [tree, lang, ensureContentLoaded]);

  const allTopicIds = useMemo(() => {
    const ids: string[] = [];
    for (const sec of tree.sections) {
      for (const top of sec.topics) {
        ids.push(top.id);
      }
    }
    return ids;
  }, [tree]);

  const stats = useMemo(() => {
    let done = 0;
    let learning = 0;
    let skip = 0;
    for (const id of allTopicIds) {
      const st = progress[id];
      if (st === 'done') done++;
      else if (st === 'learning') learning++;
      else if (st === 'skip') skip++;
    }
    const total = allTopicIds.length || 1;
    const pct = Math.round((done / total) * 100);
    return { done, learning, skip, total: allTopicIds.length, pct };
  }, [allTopicIds, progress]);

  const selectedEntry = selected
    ? activeContent?.[selected.id] ??
      (selected.parentTopic ? activeContent?.[selected.parentTopic.id] : undefined)
    : undefined;

  const groupedLinks = useMemo(() => {
    if (!selectedEntry?.links?.length) return {};
    const groups: Partial<Record<TopicLinkKind, typeof selectedEntry.links>> = {};
    for (const l of selectedEntry.links) {
      groups[l.kind] = groups[l.kind] ?? [];
      groups[l.kind]!.push(l);
    }
    return groups;
  }, [selectedEntry]);

  const statusBadge = (id: string, size = 'h-4 w-4') => {
    const st = progress[id];
    if (st === 'done') {
      return <CheckCircle2 className={`${size} shrink-0 text-emerald-400`} />;
    }
    if (st === 'learning') {
      return <Clock className={`${size} shrink-0 text-cyan-400`} />;
    }
    if (st === 'skip') {
      return <SkipForward className={`${size} shrink-0 text-zinc-500`} />;
    }
    return <Circle className={`${size} shrink-0 text-zinc-600`} />;
  };

  const selectedBody =
    selectedEntry?.[lang]?.body ||
    selectedEntry?.it?.body ||
    selectedEntry?.en?.body ||
    '';

  const mergedDiagramIds = useMemo(() => {
    const set = new Set(diagramTopicIds);
    if (activeContent) {
      for (const [id, entry] of Object.entries(activeContent)) {
        if (entry?.diagram) set.add(id);
      }
    }
    return Array.from(set);
  }, [diagramTopicIds, activeContent]);

  const personalTip = selected
    ? getTopicPersonalTip(slug, selected.id, selectedEntry?.personalTip)
    : undefined;
  const hasDiagram = Boolean(selectedEntry?.diagram);

  return (
    <div className="relative w-full" data-hydrated={hydrated ? 'true' : 'false'}>
      {/* Progress & Controls HUD */}
      <div className="surface-card mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <div className="flex items-center gap-2 font-mono text-xs text-zinc-300">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
            <span className="tracking-wider text-zinc-400 uppercase">
              {t(lang, 'roadmap.progress')}:
            </span>
            <span className="font-bold text-white tabular-nums">
              {stats.done}/{stats.total} ({stats.pct}%)
            </span>
          </div>

          <div className="h-2 w-32 overflow-hidden rounded-full bg-white/10 sm:w-44">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${stats.pct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {stats.done}
            </span>
            <span className="inline-flex items-center gap-1.5 text-cyan-300">
              <Clock className="h-3.5 w-3.5" />
              {stats.learning}{' '}
              <span className="hidden text-zinc-400 sm:inline">
                {t(lang, 'roadmap.learning')}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <SkipForward className="h-3.5 w-3.5" />
              {stats.skip}{' '}
              <span className="hidden sm:inline">
                {t(lang, 'roadmap.skipped')}
              </span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {projectsCount > 0 && projectsHref && (
            <a
              href={projectsHref}
              data-testid="hud-projects-link"
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-2 font-mono text-[11px] font-semibold text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white"
            >
              <FolderGit2 className="h-3.5 w-3.5" />
              <span>
                {t(lang, 'roadmap.practiceProjects')} ({projectsCount})
              </span>
            </a>
          )}

          <div
            data-testid="roadmap-view-switch"
            className="flex rounded-xl border border-white/[0.08] bg-[#090A14]/70 p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              className={`flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                viewMode === 'graph'
                  ? 'bg-violet-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              {t(lang, 'roadmap.graphView')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                viewMode === 'list'
                  ? 'bg-violet-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              {t(lang, 'roadmap.listView')}
            </button>
          </div>
        </div>
      </div>

      {/* INTERACTIVE @xyflow/react MAP VIEW */}
      {viewMode === 'graph' && (
        <RoadmapFlowCanvas
          slug={slug}
          tree={tree}
          lang={lang}
          progress={progress}
          selectedNodeId={selected?.id ?? null}
          diagramTopicIds={mergedDiagramIds}
          projectsCount={projectsCount}
          projectsHref={projectsHref}
          onSelectTopic={openTopic}
          onSelectSubtopic={openSubtopic}
          onPrefetchContent={ensureContentLoaded}
        />
      )}

      {/* LIST VIEW (Responsive, Accessible, Zero Nested Buttons) */}
      {viewMode === 'list' && (
        <div className="space-y-6" onPointerEnter={ensureContentLoaded}>
          {tree.sections.map((sec, sIdx) => (
            <section key={sec.id} className="surface-card rounded-3xl p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-violet-500/20 px-2.5 py-1 font-mono text-xs font-bold text-violet-300">
                    {String(sIdx + 1).padStart(2, '0')}
                  </span>
                  <h2 className="text-lg font-bold tracking-tight text-white">
                    {sec.title[lang] || sec.title.it || sec.title.en}
                  </h2>
                </div>
                <span className="font-mono text-xs text-zinc-400 tabular-nums">
                  {sec.topics.filter((top) => progress[top.id] === 'done').length}/
                  {sec.topics.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {sec.topics.map((topic) => (
                  <div
                    key={topic.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#090A14]/75 p-4 transition-colors hover:border-cyan-400/40"
                  >
                    <button
                      type="button"
                      data-testid={`roadmap-list-node-${topic.id}`}
                      onClick={() =>
                        openTopic(
                          topic,
                          sec.title[lang] || sec.title.it || sec.title.en,
                        )
                      }
                      className="flex min-h-[40px] w-full cursor-pointer items-start justify-between gap-2 text-left"
                    >
                      <span className="text-sm font-semibold text-zinc-100 hover:text-white">
                        {topic.title[lang] || topic.title.it || topic.title.en}
                      </span>
                      {statusBadge(topic.id)}
                    </button>

                    {topic.children && topic.children.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-2.5">
                        {topic.children.map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() =>
                              openSubtopic(
                                ch,
                                sec.title[lang] || sec.title.it || sec.title.en,
                                topic,
                              )
                            }
                            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:border-violet-400/60 hover:bg-violet-500/20 hover:text-white"
                          >
                            {statusBadge(ch.id, 'h-3 w-3')}
                            <span>
                              {ch.title[lang] || ch.title.it || ch.title.en}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* CENTERED MODAL FOR TOPIC DETAILS (Split-Screen when diagram exists, compact centered otherwise) */}
      {selected &&
        hydrated &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-testid="roadmap-drawer-backdrop"
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 p-2.5 backdrop-blur-sm sm:p-5"
            onClick={closeDrawer}
          >
            <aside
              role="dialog"
              aria-modal="true"
              aria-label={selected.title}
              data-testid="roadmap-node-modal"
              data-layout={hasDiagram ? 'split' : 'centered'}
              onClick={(e) => e.stopPropagation()}
              className={`flex max-h-[90vh] flex-col overflow-hidden rounded-3xl border border-white/[0.12] bg-[#090A14] text-zinc-100 shadow-[0_32px_90px_rgba(0,0,0,0.88)] ${
                hasDiagram
                  ? 'w-[94vw] max-w-6xl lg:h-[86vh] lg:max-h-[88vh]'
                  : 'w-full max-w-2xl max-h-[88vh]'
              }`}
            >
              <div
                className={
                  hasDiagram
                    ? 'grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(360px,43%)_1fr] lg:overflow-hidden'
                    : 'flex min-h-0 flex-1 flex-col overflow-y-auto'
                }
              >
                {/* Left (or single) Content Column */}
                <div
                  className={
                    hasDiagram
                      ? 'flex min-h-0 flex-col border-b border-white/[0.08] p-5 sm:p-7 lg:overflow-y-auto lg:border-r lg:border-b-0'
                      : 'flex flex-col p-6 sm:p-8'
                  }
                >
                  {selected.parentTopic && (
                    <button
                      type="button"
                      data-testid="drawer-parent-breadcrumb"
                      onClick={() =>
                        openTopic(selected.parentTopic!, selected.sectionTitle)
                      }
                      className="mb-4 inline-flex min-h-[38px] w-fit cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-3 py-1 font-mono text-[11px] font-medium text-cyan-300 transition-colors hover:border-cyan-400/50 hover:text-white"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>
                        {t(lang, 'roadmap.backToParent')}:{' '}
                        {selected.parentTopic.title[lang] ||
                          selected.parentTopic.title.it ||
                          selected.parentTopic.title.en}
                      </span>
                    </button>
                  )}

                  <div className="mb-5 flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                    <div className="min-w-0">
                      <div className="mb-1.5 font-mono text-[10px] font-bold tracking-[0.2em] text-cyan-400 uppercase">
                        {roadmapTitle} // {selected.sectionTitle}
                      </div>
                      <h3 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                        {selected.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={closeDrawer}
                      aria-label="Close"
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] p-2 text-zinc-400 transition-colors hover:bg-white/15 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Progress controls */}
                  <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-2.5">
                    <button
                      type="button"
                      data-testid="status-done-btn"
                      onClick={() => setNodeStatus(selected.id, 'done')}
                      className={`flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                        progress[selected.id] === 'done'
                          ? 'bg-emerald-500 text-black'
                          : 'bg-white/[0.05] text-zinc-300 hover:bg-emerald-500/20 hover:text-emerald-300'
                      } ${donePulse ? 'animate-confirm-pop' : ''}`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t(lang, 'roadmap.done')}
                    </button>
                    <button
                      type="button"
                      data-testid="status-learning-btn"
                      onClick={() => setNodeStatus(selected.id, 'learning')}
                      className={`flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                        progress[selected.id] === 'learning'
                          ? 'bg-cyan-400 text-black'
                          : 'bg-white/[0.05] text-zinc-300 hover:bg-cyan-500/20 hover:text-cyan-300'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {t(lang, 'roadmap.learning')}
                    </button>
                    <button
                      type="button"
                      data-testid="status-skip-btn"
                      onClick={() => setNodeStatus(selected.id, 'skip')}
                      className={`flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                        progress[selected.id] === 'skip'
                          ? 'bg-zinc-600 text-white'
                          : 'bg-white/[0.05] text-zinc-300 hover:bg-white/15'
                      }`}
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      {t(lang, 'roadmap.skip')}
                    </button>
                    {progress[selected.id] && (
                      <button
                        type="button"
                        onClick={() => setNodeStatus(selected.id, null)}
                        className="ml-auto flex min-h-[42px] cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs text-zinc-400 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        {t(lang, 'roadmap.resetStatus')}
                      </button>
                    )}
                  </div>

                  {/* "Dal mio studio" personal highlight */}
                  {personalTip && (
                    <div
                      data-testid="drawer-personal-tip"
                      className="mb-5 rounded-2xl border border-violet-400/35 bg-violet-500/10 p-4"
                    >
                      <div className="mb-1.5 flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-violet-500 to-cyan-400 font-mono text-[9px] font-bold text-white">
                          SK
                        </span>
                        <span className="font-mono text-[10px] font-bold tracking-wider text-violet-200 uppercase">
                          {t(lang, 'roadmap.fromMyStudio')}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-violet-50/90">
                        {personalTip[lang] || personalTip.it || personalTip.en}
                      </p>
                    </div>
                  )}

                  {/* Body Markdown (lazy fetched on demand) */}
                  {isLoadingContent && !selectedBody ? (
                    <div className="space-y-3 py-2" aria-busy="true">
                      <div className="h-4 w-5/6 animate-pulse rounded-lg bg-white/[0.06]" />
                      <div className="h-4 w-full animate-pulse rounded-lg bg-white/[0.06]" />
                      <div className="h-4 w-3/4 animate-pulse rounded-lg bg-white/[0.06]" />
                      <p className="font-mono text-[11px] text-zinc-500">
                        {t(lang, 'roadmap.loadingContent')}
                      </p>
                    </div>
                  ) : (
                    <div className="prose prose-invert prose-sm max-w-none leading-relaxed text-zinc-300 prose-code:rounded prose-code:bg-white/10 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-cyan-200 prose-code:before:content-none prose-code:after:content-none prose-pre:rounded-xl prose-pre:border prose-pre:border-white/10 prose-pre:bg-[#0D1020]">
                      <ReactMarkdown>{selectedBody || selected.title}</ReactMarkdown>
                    </div>
                  )}

                  {/* Clickable Subtopics */}
                  {selected.children.length > 0 && (
                    <div className="mt-6">
                      <h4 className="mb-2.5 font-mono text-[11px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
                        {t(lang, 'roadmap.subtopics')}
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {selected.children.map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() =>
                              openSubtopic(
                                ch,
                                selected.sectionTitle,
                                selected.parentTopic ?? {
                                  id: selected.id,
                                  title: { it: selected.title, en: selected.title },
                                  optional: selected.optional,
                                  children: selected.children,
                                },
                              )
                            }
                            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-violet-400/60 hover:bg-violet-500/20 hover:text-white"
                          >
                            {statusBadge(ch.id, 'h-3.5 w-3.5')}
                            <span>{ch.title[lang] || ch.title.it || ch.title.en}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Obsidian Note Link (opt-in via ?obsidian=1) */}
                  {obsidianEnabled && selectedEntry?.notePath && (
                    <div className="mt-6 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4">
                      <div className="mb-2 flex items-center gap-2 font-mono text-[10px] font-bold tracking-wider text-violet-300 uppercase">
                        <FileCode2 className="h-3.5 w-3.5" />
                        <span>
                          {t(lang, 'roadmap.noteLabel')}: {selectedEntry.notePath}
                        </span>
                      </div>
                      <a
                        href={`obsidian://open?vault=IT_notes&file=${encodeURIComponent(
                          selectedEntry.notePath.replace(/\.md$/, ''),
                        )}`}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-500 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-violet-400"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        {t(lang, 'roadmap.openNote')}
                      </a>
                    </div>
                  )}

                  {/* External Resources grouped by kind */}
                  {selectedEntry?.links && selectedEntry.links.length > 0 && (
                    <div className="mt-6">
                      <h4 className="mb-3 font-mono text-[11px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
                        {t(lang, 'roadmap.resources')}
                      </h4>
                      <div className="space-y-3">
                        {(['doc', 'wiki', 'forum', 'video'] as TopicLinkKind[]).map(
                          (kind) => {
                            const items = groupedLinks[kind];
                            if (!items || items.length === 0) return null;
                            return (
                              <div key={kind} className="space-y-1.5">
                                <div className="font-mono text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                                  {t(lang, `roadmap.kind.${kind}`)}
                                </div>
                                {items.map((link) => (
                                  <a
                                    key={link.url}
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-cyan-400/50 hover:bg-cyan-500/10 hover:text-white"
                                  >
                                    <span className="flex items-center gap-2 truncate">
                                      {LINK_KIND_ICONS[kind]}
                                      <span className="truncate">{link.title}</span>
                                    </span>
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                                  </a>
                                ))}
                              </div>
                            );
                          },
                        )}
                      </div>
                    </div>
                  )}

                  {/* Copy direct ?topic= link */}
                  <div className="mt-6 border-t border-white/[0.08] pt-4">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const url = new URL(window.location.href);
                          url.searchParams.set('topic', selected.id);
                          await navigator.clipboard?.writeText(url.toString());
                          setLinkCopied(true);
                          window.setTimeout(() => setLinkCopied(false), 2000);
                        } catch {}
                      }}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 font-mono text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                    >
                      <span>
                        {linkCopied
                          ? t(lang, 'roadmap.nodeLinkCopied')
                          : t(lang, 'roadmap.copyNodeLink')}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Right Split-Screen Column: Always-visible Full-Height Concept Map */}
                {hasDiagram && selectedEntry?.diagram && (
                  <div
                    data-testid="modal-diagram-pane"
                    className="flex min-h-[360px] flex-col bg-[#060711] p-4 sm:p-5 lg:min-h-0 lg:overflow-hidden"
                  >
                    <React.Suspense
                      fallback={
                        <div className="h-full min-h-[300px] w-full animate-pulse rounded-2xl border border-white/[0.08] bg-white/[0.03]" />
                      }
                    >
                      <LazyMermaidRenderer
                        content={selectedEntry.diagram}
                        title={selected.title}
                        lang={lang}
                        storageScope={`${slug}-${selected.id}`}
                        fullHeight
                      />
                    </React.Suspense>
                  </div>
                )}
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </div>
  );
}
