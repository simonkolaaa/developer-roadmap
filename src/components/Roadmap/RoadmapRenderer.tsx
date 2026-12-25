import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileCode2,
  Globe,
  Layers,
  List,
  Maximize2,
  MessageSquare,
  RotateCcw,
  SkipForward,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  RoadmapChildTopic,
  RoadmapContentMap,
  RoadmapTopic,
  RoadmapTree,
  TopicLinkKind,
} from '../../lib/roadmap-schema';
import { localizePath, t, type Lang } from '../../i18n/ui';
import { MermaidRenderer } from '../MermaidRenderer';

export type NodeStatus = 'done' | 'learning' | 'skip';

export interface RoadmapRendererProps {
  slug: string;
  roadmapTitle: string;
  tree: RoadmapTree;
  content: RoadmapContentMap;
  lang: Lang;
  basePath?: string;
}

interface SelectedNodeState {
  id: string;
  title: string;
  optional?: boolean;
  sectionTitle: string;
  children: RoadmapChildTopic[];
  parentId?: string;
}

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
  content,
  lang,
  basePath = '',
}: RoadmapRendererProps) {
  const storageKey = `dev-roadmaps-progress:${slug}`;
  const [progress, setProgress] = useState<Record<string, NodeStatus>>({});
  const [selected, setSelected] = useState<SelectedNodeState | null>(null);
  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [hydrated, setHydrated] = useState(false);
  const [obsidianEnabled, setObsidianEnabled] = useState(false);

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

  // Pan & Zoom state for the interactive graph canvas
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragState = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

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

  const setNodeStatus = useCallback(
    (nodeId: string, status: NodeStatus | null) => {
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

  // Close drawer on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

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

  // Layout geometry calculation for SVG connectors & alternating left/right branch cards
  const layout = useMemo(() => {
    const CARD_W = 290;
    const CANVAS_W = 920;
    const CENTER_X = CANVAS_W / 2;
    const LEFT_X = 48;
    const RIGHT_X = CANVAS_W - 48 - CARD_W;
    const SECTION_HEADER_H = 56;
    const TOPIC_ROW_H = 112;
    const SECTION_GAP = 54;

    let cursorY = 36;
    const positionedSections: Array<{
      id: string;
      index: number;
      title: string;
      y: number;
      topics: Array<{
        topic: RoadmapTopic;
        side: 'left' | 'right';
        x: number;
        y: number;
        h: number;
      }>;
    }> = [];

    for (let sIdx = 0; sIdx < tree.sections.length; sIdx++) {
      const sec = tree.sections[sIdx];
      const secY = cursorY;
      cursorY += SECTION_HEADER_H + 24;

      const positionedTopics: (typeof positionedSections)[number]['topics'] = [];
      for (let tIdx = 0; tIdx < sec.topics.length; tIdx++) {
        const topic = sec.topics[tIdx];
        const side: 'left' | 'right' = tIdx % 2 === 0 ? 'left' : 'right';
        const extraRows = topic.children && topic.children.length > 0 ? 28 : 0;
        const h = 76 + extraRows;
        positionedTopics.push({
          topic,
          side,
          x: side === 'left' ? LEFT_X : RIGHT_X,
          y: cursorY,
          h,
        });
        cursorY += Math.max(TOPIC_ROW_H, h + 26);
      }

      positionedSections.push({
        id: sec.id,
        index: sIdx,
        title: sec.title[lang],
        y: secY,
        topics: positionedTopics,
      });

      cursorY += SECTION_GAP;
    }

    return {
      width: CANVAS_W,
      height: Math.max(cursorY + 40, 480),
      centerX: CENTER_X,
      cardW: CARD_W,
      sections: positionedSections,
    };
  }, [tree, lang]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setZoom((z) => Math.min(1.65, Math.max(0.5, Number((z + delta).toFixed(2)))));
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    setPan({
      x: dragState.current.origX + (e.clientX - dragState.current.startX),
      y: dragState.current.origY + (e.clientY - dragState.current.startY),
    });
  };

  const onPointerUp = () => {
    dragState.current.active = false;
  };

  const openTopic = (
    topic: RoadmapTopic | RoadmapChildTopic,
    sectionTitle: string,
    parentId?: string,
  ) => {
    setSelected({
      id: topic.id,
      title: topic.title[lang],
      optional: topic.optional,
      sectionTitle,
      children: 'children' in topic ? (topic.children ?? []) : [],
      parentId,
    });
  };

  const selectedEntry = selected
    ? content[selected.id] ?? (selected.parentId ? content[selected.parentId] : undefined)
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

  const statusBadge = (id: string) => {
    const st = progress[id];
    if (st === 'done') {
      return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />;
    }
    if (st === 'learning') {
      return <Clock className="h-4 w-4 shrink-0 text-cyan-400" />;
    }
    if (st === 'skip') {
      return <SkipForward className="h-4 w-4 shrink-0 text-zinc-500" />;
    }
    return <Circle className="h-4 w-4 shrink-0 text-zinc-600" />;
  };

  const topicPageHref = (topicId: string) =>
    localizePath(`${basePath}/${slug}/${topicId}`, lang);

  return (
    <div className="relative w-full" data-hydrated={hydrated ? 'true' : 'false'}>
      {/* Progress & Controls HUD */}
      <div className="surface-card mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 font-mono text-xs text-zinc-300">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
            <span className="uppercase tracking-wider text-zinc-400">
              {t(lang, 'roadmap.progress')}:
            </span>
            <span className="font-bold text-white">
              {stats.done}/{stats.total} ({stats.pct}%)
            </span>
          </div>

          <div className="h-2 w-36 overflow-hidden rounded-full bg-white/10 sm:w-48">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${stats.pct}%` }}
            />
          </div>

          <span className="hidden font-mono text-[11px] text-zinc-500 md:inline">
            {t(lang, 'roadmap.clickHint')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-white/[0.08] bg-[#090A14]/70 p-1">
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              className={`flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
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
              className={`flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                viewMode === 'list'
                  ? 'bg-violet-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              {t(lang, 'roadmap.listView')}
            </button>
          </div>

          {viewMode === 'graph' && (
            <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#090A14]/70 p-1">
              <button
                type="button"
                title={t(lang, 'roadmap.zoomOut')}
                onClick={() =>
                  setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))
                }
                className="inline-flex min-h-[40px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[42px] text-center font-mono text-[11px] text-zinc-400">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                title={t(lang, 'roadmap.zoomIn')}
                onClick={() =>
                  setZoom((z) => Math.min(1.65, Number((z + 0.15).toFixed(2))))
                }
                className="inline-flex min-h-[40px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title={t(lang, 'roadmap.zoomReset')}
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="inline-flex min-h-[40px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* GRAPH VIEW */}
      {viewMode === 'graph' && (
        <div
          ref={viewportRef}
          data-lenis-prevent
          onWheel={handleWheel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          className="relative overflow-x-auto overflow-y-auto rounded-3xl border border-white/[0.08] bg-[#06070F] shadow-[0_25px_80px_rgba(0,0,0,0.6)] cursor-grab active:cursor-grabbing"
          style={{
            backgroundImage:
              'radial-gradient(rgba(139, 92, 246, 0.14) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
            maxHeight: '78vh',
          }}
        >
          <div
            className="relative mx-auto origin-top transition-transform duration-75"
            style={{
              width: layout.width,
              height: layout.height,
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            }}
          >
            {/* Central Spine & Curved SVG Connectors */}
            <svg
              width={layout.width}
              height={layout.height}
              className="pointer-events-none absolute inset-0"
            >
              <defs>
                <linearGradient id={`spine-${slug}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.85" />
                  <stop offset="50%" stopColor="#22D3EE" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.7" />
                </linearGradient>
              </defs>

              {/* Spine line */}
              {layout.sections.length > 0 && (
                <line
                  x1={layout.centerX}
                  y1={layout.sections[0].y + 24}
                  x2={layout.centerX}
                  y2={layout.height - 60}
                  stroke={`url(#spine-${slug})`}
                  strokeWidth={2.5}
                />
              )}

              {/* Branch connectors */}
              {layout.sections.map((sec) =>
                sec.topics.map(({ topic, side, x, y, h }) => {
                  const targetX = side === 'left' ? x + layout.cardW : x;
                  const targetY = y + h / 2;
                  const startX = layout.centerX;
                  const startY = targetY;
                  const ctrlOffset = side === 'left' ? -60 : 60;
                  const isDone = progress[topic.id] === 'done';

                  return (
                    <g key={`edge-${topic.id}`}>
                      <path
                        d={`M ${startX} ${startY} C ${startX + ctrlOffset} ${startY}, ${targetX - ctrlOffset} ${targetY}, ${targetX} ${targetY}`}
                        fill="none"
                        stroke={isDone ? '#10B981' : topic.optional ? '#64748b' : '#22D3EE'}
                        strokeOpacity={isDone ? 0.85 : 0.45}
                        strokeWidth={topic.optional ? 1.5 : 2}
                        strokeDasharray={topic.optional ? '5 5' : undefined}
                      />
                      <circle
                        cx={startX}
                        cy={startY}
                        r={4}
                        fill={isDone ? '#10B981' : '#22D3EE'}
                      />
                    </g>
                  );
                }),
              )}
            </svg>

            {/* Section Nodes along spine */}
            {layout.sections.map((sec) => (
              <div
                key={sec.id}
                style={{
                  position: 'absolute',
                  left: layout.centerX - 165,
                  top: sec.y,
                  width: 330,
                }}
                className="z-10 flex items-center justify-center"
              >
                <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-violet-400/40 bg-[#0F1120]/95 px-4 py-2.5 shadow-[0_0_25px_rgba(139,92,246,0.2)] backdrop-blur-md">
                  <span className="font-mono text-[10px] font-bold tracking-widest text-violet-300">
                    {String(sec.index + 1).padStart(2, '0')}
                  </span>
                  <span className="truncate text-center text-xs font-bold tracking-wide text-white">
                    {sec.title}
                  </span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                    {sec.topics.length}
                  </span>
                </div>
              </div>
            ))}

            {/* Topic Nodes Left/Right */}
            {layout.sections.map((sec) =>
              sec.topics.map(({ topic, x, y }) => {
                const st = progress[topic.id];
                const isSelected = selected?.id === topic.id;
                const borderClass =
                  st === 'done'
                    ? 'border-emerald-400/50 bg-emerald-950/20'
                    : st === 'learning'
                      ? 'border-cyan-400/50 bg-cyan-950/20'
                      : st === 'skip'
                        ? 'border-zinc-700/60 bg-zinc-900/40 opacity-65'
                        : 'border-white/[0.1] bg-[#0F1120]/95 hover:border-cyan-400/50';

                return (
                  <div
                    key={topic.id}
                    style={{
                      position: 'absolute',
                      left: x,
                      top: y,
                      width: layout.cardW,
                    }}
                    className="z-10"
                  >
                    <button
                      type="button"
                      onClick={() => openTopic(topic, sec.title)}
                      data-testid={`roadmap-node-${topic.id}`}
                      className={`group w-full cursor-pointer rounded-2xl border p-3.5 text-left shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(34,211,238,0.18)] ${borderClass} ${
                        isSelected ? 'ring-2 ring-cyan-400' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold leading-snug text-zinc-100 group-hover:text-white">
                          {topic.title[lang]}
                        </span>
                        {statusBadge(topic.id)}
                      </div>

                      {topic.optional && (
                        <span className="mt-1.5 inline-block rounded-full border border-zinc-600/50 bg-zinc-800/70 px-2 py-0.5 font-mono text-[9px] text-zinc-400 uppercase">
                          {t(lang, 'roadmap.optional')}
                        </span>
                      )}

                      {topic.children && topic.children.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {topic.children.map((ch) => (
                            <span
                              key={ch.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                openTopic(ch, sec.title, topic.id);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-zinc-300 transition-colors hover:border-purple-400/60 hover:bg-purple-500/20 hover:text-white"
                            >
                              {ch.title[lang]}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  </div>
                );
              }),
            )}
          </div>
        </div>
      )}

      {/* LIST VIEW (Responsive & Accessible) */}
      {viewMode === 'list' && (
        <div className="space-y-8">
          {tree.sections.map((sec, sIdx) => (
            <section
              key={sec.id}
              className="surface-card rounded-3xl p-5 sm:p-6"
            >
              <div className="mb-4 flex items-center gap-3 border-b border-white/[0.08] pb-3">
                <span className="rounded-lg bg-violet-500/20 px-2.5 py-1 font-mono text-xs font-bold text-violet-300">
                  {String(sIdx + 1).padStart(2, '0')}
                </span>
                <h2 className="text-lg font-bold tracking-tight text-white">
                  {sec.title[lang]}
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {sec.topics.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => openTopic(topic, sec.title[lang])}
                    className="flex min-h-[52px] cursor-pointer flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#090A14]/70 p-4 text-left transition-all hover:border-cyan-400/40 hover:bg-[#0F1120]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-bold text-zinc-100">
                        {topic.title[lang]}
                      </span>
                      {statusBadge(topic.id)}
                    </div>
                    {topic.children && topic.children.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {topic.children.map((ch) => (
                          <span
                            key={ch.id}
                            className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-zinc-400"
                          >
                            {ch.title[lang]}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* SIDE DRAWER FOR TOPIC DETAILS */}
      {selected && (
        <div
          className="fixed inset-0 z-[120] flex justify-end bg-black/65 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <aside
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-white/[0.1] bg-[#090A14] p-6 text-zinc-100 shadow-[-20px_0_60px_rgba(0,0,0,0.8)] sm:p-8"
          >
            <div className="mb-6 flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <div className="mb-1.5 font-mono text-[10px] font-bold tracking-[0.2em] text-cyan-400 uppercase">
                  {roadmapTitle} // {selected.sectionTitle}
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-white">
                  {selected.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] p-2 text-zinc-400 transition-colors hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Progress controls */}
            <div className="mb-6 flex flex-wrap items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3">
              <button
                type="button"
                onClick={() => setNodeStatus(selected.id, 'done')}
                className={`flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  progress[selected.id] === 'done'
                    ? 'bg-emerald-500 text-black'
                    : 'bg-white/[0.05] text-zinc-300 hover:bg-emerald-500/20 hover:text-emerald-300'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t(lang, 'roadmap.done')}
              </button>
              <button
                type="button"
                onClick={() => setNodeStatus(selected.id, 'learning')}
                className={`flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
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
                onClick={() => setNodeStatus(selected.id, 'skip')}
                className={`flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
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
                  className="ml-auto flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs text-zinc-400 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  {t(lang, 'roadmap.resetStatus')}
                </button>
              )}
            </div>

            {/* Body Markdown */}
            <div className="prose prose-invert prose-sm max-w-none leading-relaxed text-zinc-300">
              <ReactMarkdown>
                {selectedEntry?.[lang]?.body ||
                  selectedEntry?.it?.body ||
                  selectedEntry?.en?.body ||
                  selected.title}
              </ReactMarkdown>
            </div>

            {/* Subtopics */}
            {selected.children.length > 0 && (
              <div className="mt-6">
                <h4 className="mb-2.5 font-mono text-[11px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
                  {t(lang, 'roadmap.subtopics')}
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selected.children.map((ch) => (
                    <span
                      key={ch.id}
                      className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200"
                    >
                      {ch.title[lang]}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Obsidian Note Link (opt-in via ?obsidian=1) */}
            {obsidianEnabled && selectedEntry?.notePath && (
              <div className="mt-6 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4">
                <div className="mb-2 flex items-center gap-2 font-mono text-[10px] font-bold tracking-wider text-violet-300 uppercase">
                  <FileCode2 className="h-3.5 w-3.5" />
                  <span>{t(lang, 'roadmap.noteLabel')}: {selectedEntry.notePath}</span>
                </div>
                <a
                  href={`obsidian://open?vault=IT_notes&file=${encodeURIComponent(selectedEntry.notePath.replace(/\.md$/, ''))}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-500 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-violet-400"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {t(lang, 'roadmap.openNote')}
                </a>
              </div>
            )}

            {/* Embedded Mermaid Concept Map */}
            {selectedEntry?.diagram && (
              <div className="mt-6">
                <h4 className="mb-2.5 font-mono text-[11px] font-bold tracking-[0.2em] text-purple-300 uppercase">
                  {t(lang, 'roadmap.diagram')}
                </h4>
                <MermaidRenderer
                  content={selectedEntry.diagram}
                  storageScope={`${slug}-${selected.id}`}
                />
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
                              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-cyan-400/50 hover:bg-cyan-500/10 hover:text-white"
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

            {/* Link to standalone SEO topic page */}
            <div className="mt-8 border-t border-white/10 pt-4">
              <a
                href={topicPageHref(selected.parentId || selected.id)}
                className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-cyan-400 hover:text-cyan-300"
              >
                <span>{t(lang, 'roadmap.fullTopicPage')}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
