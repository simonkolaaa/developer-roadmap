import React, {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Background,
  BackgroundVariant,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useNodesState,
  useReactFlow,
  type Node,
  type NodeProps,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  CheckCircle2,
  Clock,
  FolderGit2,
  Info,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  ScanSearch,
  SkipForward,
} from 'lucide-react';
import type {
  RoadmapChildTopic,
  RoadmapTopic,
  RoadmapTree,
} from '../../lib/roadmap-schema';
import {
  buildRoadmapFlow,
  computeInitialFlowViewport,
  FLOW_VIEWPORT_CONFIG,
  isViewportAlreadyFitted,
  PHASE_ACCENTS,
  REGION_CONSTANTS,
  type ActivePhaseValue,
  type FlowBounds,
  type FlowNodeStatus,
  type RegionNodeData,
  type TopicPriority,
} from '../../lib/roadmap-flow-layout';
import { t, type Lang } from '../../i18n/ui';

interface RegionActionsValue {
  onSelectTopic: (topic: RoadmapTopic, sectionTitle: string) => void;
  onSelectSubtopic: (
    child: RoadmapChildTopic,
    sectionTitle: string,
    parentTopic: RoadmapTopic,
  ) => void;
  lang: Lang;
}

const RegionActionsContext = createContext<RegionActionsValue>({
  onSelectTopic: () => {},
  onSelectSubtopic: () => {},
  lang: 'it',
});

const HIDDEN_HANDLE_STYLE: React.CSSProperties = {
  opacity: 0,
  width: 2,
  height: 2,
  minWidth: 0,
  minHeight: 0,
  border: 'none',
  background: 'transparent',
  pointerEvents: 'none',
};

function renderRightIndicator(
  status: FlowNodeStatus,
  priority: TopicPriority,
  hasDiagram?: boolean,
) {
  const diagramDot = hasDiagram ? (
    <span
      title="Mappa concettuale inclusa"
      className="h-2 w-2 shrink-0 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.9)]"
      aria-hidden="true"
    />
  ) : null;

  if (status === 'done') {
    return (
      <span className="flex shrink-0 items-center gap-1.5">
        {diagramDot}
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
      </span>
    );
  }
  if (status === 'learning') {
    return (
      <span className="flex shrink-0 items-center gap-1.5">
        {diagramDot}
        <Clock className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
      </span>
    );
  }
  if (status === 'skip') {
    return <SkipForward className="h-3.5 w-3.5 shrink-0 text-zinc-500" />;
  }
  if (hasDiagram) {
    return diagramDot;
  }
  if (priority === 'core') {
    return (
      <span
        className="h-2 w-2 shrink-0 rounded-full bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.9)]"
        aria-hidden="true"
      />
    );
  }
  if (priority === 'optional') {
    return (
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500"
        aria-hidden="true"
      />
    );
  }
  return null;
}

const RegionNode = memo(function RegionNode({ data }: NodeProps) {
  const d = data as unknown as RegionNodeData;
  const { onSelectTopic, onSelectSubtopic, lang } =
    useContext(RegionActionsContext);
  const accent = PHASE_ACCENTS[d.accent];
  const pct = d.total > 0 ? Math.round((d.done / d.total) * 100) : 0;

  return (
    <div
      className="pointer-events-auto"
      style={{ width: REGION_CONSTANTS.REGION_W }}
    >
      <Handle id="in-left" type="target" position={Position.Left} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="in-top" type="target" position={Position.Top} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="out-right" type="source" position={Position.Right} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="out-bottom" type="source" position={Position.Bottom} style={HIDDEN_HANDLE_STYLE} />

      <div
        className={`nodrag nopan flex flex-col overflow-hidden rounded-2xl border bg-[#0D1020]/95 shadow-[0_18px_48px_rgba(0,0,0,0.55)] backdrop-blur-md ${accent.border}`}
      >
        {/* Phase-colored Glass Header (FULL wrapping title — never truncated!) */}
        <div
          className={`border-b border-white/[0.08] bg-gradient-to-br p-4 ${accent.headerBg}`}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase ${accent.badge}`}
            >
              Mod. {String(d.sectionIndex + 1).padStart(2, '0')}
            </span>
            <span className="font-mono text-[11px] font-semibold text-zinc-200 tabular-nums">
              {d.done}/{d.total} · {pct}%
            </span>
          </div>

          <h3 className="font-space-grotesk text-[15px] font-bold leading-snug text-white">
            {d.sectionTitle}
          </h3>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/35">
            <div
              className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${accent.bar}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Topics list (real priority differentiation, zero nested buttons) */}
        <div className="space-y-2 p-3.5">
          {d.topics.map((item) => {
            const isSelected = d.selectedNodeId === item.topic.id;
            const styleClass =
              item.status === 'done'
                ? 'border-emerald-400/55 bg-emerald-950/30 hover:border-emerald-300'
                : item.status === 'learning'
                  ? 'border-cyan-400/55 bg-cyan-950/30 hover:border-cyan-300'
                  : item.status === 'skip'
                    ? 'border-zinc-700/60 bg-zinc-900/50 opacity-65'
                    : item.hasDiagram
                      ? 'border-amber-400/45 bg-amber-500/[0.06] shadow-[0_0_16px_rgba(245,158,11,0.12)] hover:border-amber-300/80'
                      : item.priority === 'core'
                        ? 'border-violet-400/45 bg-violet-500/[0.1] hover:border-cyan-400/75'
                        : item.priority === 'optional'
                          ? 'border-dashed border-white/[0.16] bg-white/[0.015] opacity-85 hover:opacity-100 hover:border-violet-400/50'
                          : 'border-white/[0.09] bg-[#12162A] hover:border-cyan-400/60';

            return (
              <div key={item.topic.id} className="space-y-1.5">
                <button
                  type="button"
                  data-testid={`roadmap-node-${item.topic.id}`}
                  onClick={() => onSelectTopic(item.topic, d.sectionTitle)}
                  className={`flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors duration-150 hover:bg-[#19203B] ${styleClass} ${
                    isSelected ? 'ring-2 ring-cyan-400' : ''
                  }`}
                >
                  <span
                    className={`text-[12.5px] leading-snug ${
                      item.priority === 'core'
                        ? 'font-semibold text-white'
                        : 'font-medium text-zinc-200'
                    }`}
                  >
                    {item.title}
                  </span>
                  {renderRightIndicator(item.status, item.priority, item.hasDiagram)}
                </button>

                {item.children.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pl-2.5">
                    {item.children.map((ch) => (
                      <button
                        key={ch.child.id}
                        type="button"
                        data-testid={`roadmap-subnode-${ch.child.id}`}
                        onClick={() =>
                          onSelectSubtopic(
                            ch.child,
                            d.sectionTitle,
                            item.topic,
                          )
                        }
                        className={`inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition-colors hover:border-violet-400/60 hover:text-white ${
                          ch.status === 'done'
                            ? 'border-emerald-400/50 bg-emerald-950/25 text-emerald-200'
                            : ch.status === 'learning'
                              ? 'border-cyan-400/50 bg-cyan-950/25 text-cyan-200'
                              : 'border-dashed border-white/[0.15] bg-white/[0.03] text-zinc-300'
                        }`}
                      >
                        {ch.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Integrated "Nota di Simon" Footer inside Region (zero lateral imbalance!) */}
        {d.personalNote && (
          <div className="border-t border-dashed border-violet-400/35 bg-violet-950/25 px-4 py-3">
            <div className="mb-1 flex items-center gap-1.5">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-gradient-to-br from-violet-500 to-cyan-400 font-mono text-[8px] font-bold text-white">
                SK
              </span>
              <span className="font-mono text-[9.5px] font-bold tracking-wider text-violet-200 uppercase">
                {t(lang, 'roadmap.simonNote')}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-zinc-200/90">
              {d.personalNote}
            </p>
            {d.projectsHref && (d.projectsCount ?? 0) > 0 && (
              <a
                href={d.projectsHref}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/20 hover:text-white"
              >
                <FolderGit2 className="h-3 w-3" />
                {t(lang, 'roadmap.openProjects')} ({d.projectsCount})
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

const NODE_TYPES: NodeTypes = {
  region: RegionNode,
};

export interface RoadmapFlowCanvasProps {
  slug?: string;
  tree: RoadmapTree;
  lang: Lang;
  progress: Record<string, FlowNodeStatus>;
  selectedNodeId?: string | null;
  diagramTopicIds?: string[];
  projectsCount?: number;
  projectsHref?: string;
  onSelectTopic: (topic: RoadmapTopic, sectionTitle: string) => void;
  onSelectSubtopic: (
    child: RoadmapChildTopic,
    sectionTitle: string,
    parentTopic: RoadmapTopic,
  ) => void;
  onPrefetchContent?: () => void;
}

function RoadmapFlowInner({
  slug = '',
  tree,
  lang,
  progress,
  selectedNodeId = null,
  diagramTopicIds = [],
  projectsCount = 0,
  projectsHref,
  onSelectTopic,
  onSelectSubtopic,
  onPrefetchContent,
}: RoadmapFlowCanvasProps) {
  const { fitView, setViewport, getNodes, getViewport, zoomIn, zoomOut } =
    useReactFlow();
  const nodesInitialized = useNodesInitialized();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activePhase, setActivePhase] = useState<ActivePhaseValue>(0);
  const [legendOpen, setLegendOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFittedView, setIsFittedView] = useState(false);
  const appliedViewportKeyRef = useRef<string | null>(null);
  const hasMountedOnceRef = useRef(false);

  // Reset phase & viewport key cleanly whenever the roadmap changes
  useEffect(() => {
    setActivePhase(0);
    setIsFittedView(false);
    appliedViewportKeyRef.current = null;
  }, [slug]);

  const { phases, nodes, edges } = useMemo(
    () =>
      buildRoadmapFlow({
        slug,
        tree,
        lang,
        progress,
        activePhase,
        selectedNodeId,
        diagramTopicIds,
        projectsCount,
        projectsHref,
      }),
    [
      slug,
      tree,
      lang,
      progress,
      activePhase,
      selectedNodeId,
      diagramTopicIds,
      projectsCount,
      projectsHref,
    ],
  );

  // Keep React Flow nodes stateful with onNodesChange so @xyflow/react v12 stores real
  // ResizeObserver dimensions (node.measured) — required for accurate fitView() & bounds!
  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node>(
    () => nodes as unknown as Node[],
  );

  useEffect(() => {
    setFlowNodes((prev) => {
      const prevMap = new Map(prev.map((n) => [n.id, n]));
      return (nodes as unknown as Node[]).map((n) => {
        const existing = prevMap.get(n.id);
        return existing?.measured ? { ...n, measured: existing.measured } : n;
      });
    });
  }, [nodes, setFlowNodes]);

  const currentViewKey = `${slug}:${activePhase}:${nodes.length}`;

  const computeGraphViewportPlan = useCallback(() => {
    const container = containerRef.current;
    const containerWidth = container?.clientWidth || window.innerWidth || 1200;
    const containerHeight = container?.clientHeight || 600;
    const isMobile =
      typeof window !== 'undefined'
        ? window.innerWidth < 768
        : containerWidth < 768;

    const currentNodes = getNodes();
    const sourceNodes =
      currentNodes.length === nodes.length ? currentNodes : (nodes as unknown as Node[]);
    if (sourceNodes.length === 0) return null;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let firstNodeBounds: FlowBounds | undefined;

    sourceNodes.forEach((n, idx) => {
      const measuredW = n.measured?.width ?? REGION_CONSTANTS.REGION_W;
      const data = n.data as RegionNodeData | undefined;
      const fallbackH =
        120 +
        (data?.topics?.length ?? 4) * 52 +
        (data?.personalNote ? 116 : 0);
      const measuredH = n.measured?.height ?? fallbackH;

      const x1 = n.position.x;
      const y1 = n.position.y;
      const x2 = x1 + measuredW;
      const y2 = y1 + measuredH;

      if (idx === 0) {
        firstNodeBounds = { x: x1, y: y1, width: measuredW, height: measuredH };
      }

      minX = Math.min(minX, x1);
      minY = Math.min(minY, y1);
      maxX = Math.max(maxX, x2);
      maxY = Math.max(maxY, y2);
    });

    const bounds: FlowBounds = {
      x: minX,
      y: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    };

    return computeInitialFlowViewport({
      bounds,
      containerWidth,
      containerHeight,
      isMobile,
      firstNodeBounds,
      padding: FLOW_VIEWPORT_CONFIG.FIT_PADDING,
    });
  }, [getNodes, nodes]);

  const applyReadingViewport = useCallback(
    (duration = 0) => {
      const plan = computeGraphViewportPlan();
      if (!plan) return;
      setViewport(plan.viewport, { duration });
      setIsFittedView(plan.mode === 'fit');
    },
    [computeGraphViewportPlan, setViewport],
  );

  // Smart initial viewport after ALL active nodes are mounted and measured
  const allActiveMeasured =
    nodesInitialized &&
    flowNodes.length === nodes.length &&
    flowNodes.length > 0 &&
    flowNodes.every((n) => (n.measured?.height ?? 0) > 0);

  useEffect(() => {
    if (appliedViewportKeyRef.current === currentViewKey) return;
    if (!allActiveMeasured) return;

    const rafId = window.requestAnimationFrame(() => {
      if (appliedViewportKeyRef.current === currentViewKey) return;
      const duration = hasMountedOnceRef.current ? 280 : 0;
      applyReadingViewport(duration);
      appliedViewportKeyRef.current = currentViewKey;
      hasMountedOnceRef.current = true;
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [currentViewKey, allActiveMeasured, applyReadingViewport]);

  const handleFitToggle = useCallback(() => {
    // Lock current view key so initial-viewport effect never overrides user's Fit click
    appliedViewportKeyRef.current = currentViewKey;
    hasMountedOnceRef.current = true;

    const plan = computeGraphViewportPlan();
    if (!plan) {
      fitView({
        padding: FLOW_VIEWPORT_CONFIG.FIT_PADDING,
        minZoom: FLOW_VIEWPORT_CONFIG.MIN_ZOOM,
        maxZoom: FLOW_VIEWPORT_CONFIG.MAX_FIT_ZOOM,
        duration: 400,
      });
      return;
    }

    const currentZoom = getViewport().zoom;
    const alreadyFitted =
      isFittedView && isViewportAlreadyFitted(currentZoom, plan.fitZoom, 0.06);

    if (alreadyFitted && plan.mode === 'reading') {
      // Already fitted -> smoothly return to comfortable initial reading zoom
      setViewport(plan.viewport, { duration: 400 });
      setIsFittedView(false);
    } else {
      // Zoomed / reading view -> smoothly fit entire active map into frame
      fitView({
        padding: FLOW_VIEWPORT_CONFIG.FIT_PADDING,
        minZoom: FLOW_VIEWPORT_CONFIG.MIN_ZOOM,
        maxZoom: FLOW_VIEWPORT_CONFIG.MAX_FIT_ZOOM,
        duration: 400,
      });
      setIsFittedView(true);
    }
  }, [
    computeGraphViewportPlan,
    currentViewKey,
    fitView,
    getViewport,
    isFittedView,
    setViewport,
  ]);

  const handleResetToStart = useCallback(() => {
    appliedViewportKeyRef.current = currentViewKey;
    hasMountedOnceRef.current = true;
    applyReadingViewport(400);
  }, [applyReadingViewport, currentViewKey]);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const actionsValue = useMemo(
    () => ({ onSelectTopic, onSelectSubtopic, lang }),
    [onSelectTopic, onSelectSubtopic, lang],
  );

  return (
    <RegionActionsContext.Provider value={actionsValue}>
      <div className="space-y-3" onPointerEnter={onPrefetchContent}>
        {/* STAGE BAR: Phase selector (default Phase 1) + Full Map */}
        <div
          data-testid="roadmap-stage-bar"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#0B0E1B]/90 p-2 backdrop-blur-md"
          role="tablist"
          aria-label={lang === 'en' ? 'Roadmap phases' : 'Fasi della roadmap'}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {phases.map((ph) => {
              const isActive = activePhase === ph.index;
              return (
                <button
                  key={ph.index}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`phase-tab-${ph.index}`}
                  onClick={() => setActivePhase(ph.index)}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                    isActive
                      ? 'border-violet-400/60 bg-violet-600 text-white shadow-[0_6px_20px_rgba(139,92,246,0.35)]'
                      : 'border-white/[0.06] bg-white/[0.03] text-zinc-300 hover:border-cyan-400/45 hover:text-white'
                  }`}
                >
                  <span>{lang === 'en' ? ph.labelEn : ph.labelIt}</span>
                </button>
              );
            })}

            {phases.length > 1 && (
              <button
                type="button"
                role="tab"
                aria-selected={activePhase === 'all'}
                data-testid="phase-tab-all"
                onClick={() => setActivePhase('all')}
                className={`inline-flex min-h-[38px] cursor-pointer items-center rounded-xl border px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                  activePhase === 'all'
                    ? 'border-cyan-400/60 bg-cyan-500 text-black'
                    : 'border-white/[0.06] bg-white/[0.03] text-cyan-300 hover:border-cyan-400/45 hover:text-white'
                }`}
              >
                {t(lang, 'roadmap.fullMap')}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="map-legend-toggle"
              onClick={() => setLegendOpen((o) => !o)}
              aria-expanded={legendOpen}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] font-semibold text-zinc-300 transition-colors hover:border-violet-400/50 hover:text-white"
            >
              <Info className="h-3.5 w-3.5 text-violet-300" />
              <span>{t(lang, 'roadmap.legend')}</span>
            </button>

            <div className="flex items-center overflow-hidden rounded-xl border border-white/[0.1] bg-white/[0.03]">
              <button
                type="button"
                data-testid="map-zoom-out"
                onClick={() => zoomOut({ duration: 200 })}
                title={lang === 'en' ? 'Zoom out' : 'Riduci zoom'}
                aria-label={lang === 'en' ? 'Zoom out' : 'Riduci zoom'}
                className="inline-flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center border-r border-white/[0.08] text-zinc-200 transition-colors hover:bg-violet-500/20 hover:text-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                data-testid="map-zoom-in"
                onClick={() => zoomIn({ duration: 200 })}
                title={lang === 'en' ? 'Zoom in' : 'Ingrandisci'}
                aria-label={lang === 'en' ? 'Zoom in' : 'Ingrandisci'}
                className="inline-flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center text-zinc-200 transition-colors hover:bg-violet-500/20 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              data-testid="map-fit-btn"
              onClick={handleFitToggle}
              title={
                lang === 'en'
                  ? 'Fit entire roadmap in view (or toggle back to reading zoom)'
                  : 'Adatta l’intera mappa nel riquadro (o torna allo zoom di lettura)'
              }
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] font-semibold text-zinc-200 transition-colors hover:border-cyan-400/50 hover:text-white"
            >
              <ScanSearch className="h-3.5 w-3.5 text-cyan-400" />
              <span>{t(lang, 'roadmap.fitPhase')}</span>
            </button>

            <button
              type="button"
              data-testid="map-reset-start-btn"
              onClick={handleResetToStart}
              title={
                lang === 'en'
                  ? 'Reset to readable zoom at the start of the roadmap'
                  : 'Torna allo zoom di lettura all’inizio della mappa'
              }
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] font-semibold text-zinc-300 transition-colors hover:border-violet-400/50 hover:text-white"
            >
              <LocateFixed className="h-3.5 w-3.5 text-violet-300" />
              <span className="hidden sm:inline">
                {t(lang, 'roadmap.resetStart')}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={
                isFullscreen
                  ? t(lang, 'roadmap.exitFullscreen')
                  : t(lang, 'roadmap.fullscreen')
              }
              aria-label={
                isFullscreen
                  ? t(lang, 'roadmap.exitFullscreen')
                  : t(lang, 'roadmap.fullscreen')
              }
              className="inline-flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.03] p-2 text-zinc-200 transition-colors hover:border-cyan-400/50 hover:text-white"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 text-cyan-400" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 text-cyan-400" />
              )}
            </button>
          </div>
        </div>

        {/* FULL-WIDTH 2D REGIONS CANVAS */}
        <div
          ref={containerRef}
          className={`relative w-full overflow-hidden rounded-3xl border border-white/[0.09] bg-[#070812] shadow-[0_24px_70px_rgba(0,0,0,0.55)] ${
            isFullscreen
              ? 'fixed inset-0 z-[150] h-screen rounded-none border-none'
              : 'h-[76vh] min-h-[560px] max-h-[860px]'
          }`}
        >
          <ReactFlow
            nodes={flowNodes}
            onNodesChange={onNodesChange}
            edges={edges}
            nodeTypes={NODE_TYPES}
            minZoom={FLOW_VIEWPORT_CONFIG.MIN_ZOOM}
            maxZoom={1.6}
            nodesDraggable={false}
            nodesConnectable={false}
            panOnScroll={false}
            zoomOnScroll={true}
            onMoveEnd={() => {
              const plan = computeGraphViewportPlan();
              if (!plan) return;
              const z = getViewport().zoom;
              setIsFittedView(isViewportAlreadyFitted(z, plan.fitZoom, 0.06));
            }}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={26}
              size={1}
              color="rgba(139, 92, 246, 0.18)"
            />
            {activePhase === 'all' && (
              <MiniMap
                className="hidden sm:block"
                position="bottom-right"
                pannable
                zoomable
                maskColor="rgba(6, 7, 15, 0.72)"
                nodeColor={(n) => {
                  const accent = (n.data as RegionNodeData)?.accent;
                  return accent ? PHASE_ACCENTS[accent].stroke : '#8B5CF6';
                }}
              />
            )}
          </ReactFlow>

          {legendOpen && (
            <div
              data-testid="map-legend-panel"
              className="absolute top-3 left-3 z-20 w-64 space-y-2 rounded-2xl border border-white/[0.12] bg-[#090A14]/95 p-3.5 text-[11px] text-zinc-300 shadow-2xl backdrop-blur-xl"
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.9)]" />
                <span>{t(lang, 'roadmap.hasDiagram')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.9)]" />
                <span>{t(lang, 'roadmap.priorityCore')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm border border-white/20 bg-[#12162A]" />
                <span>{t(lang, 'roadmap.priorityStandard')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full border border-dashed border-slate-400" />
                <span>{t(lang, 'roadmap.priorityOptional')}</span>
              </div>
              <div className="border-t border-white/[0.08] pt-2 font-mono text-[10px] text-zinc-400">
                <span className="text-emerald-300">✓ {t(lang, 'roadmap.done')}</span>
                {' · '}
                <span className="text-cyan-300">{t(lang, 'roadmap.learning')}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </RegionActionsContext.Provider>
  );
}

export function RoadmapFlowCanvas(props: RoadmapFlowCanvasProps) {
  return (
    <ReactFlowProvider key={props.slug || 'roadmap-flow'}>
      <RoadmapFlowInner {...props} />
    </ReactFlowProvider>
  );
}
