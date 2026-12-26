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
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeProps,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Crosshair,
  FolderGit2,
  Info,
  Layers,
  Maximize2,
  Minimize2,
  SkipForward,
  UnfoldVertical,
} from 'lucide-react';
import type {
  RoadmapChildTopic,
  RoadmapTopic,
  RoadmapTree,
} from '../../lib/roadmap-schema';
import {
  buildRoadmapFlow,
  FLOW_CONSTANTS,
  type FlowNodeStatus,
  type MilestoneNodeData,
  type SimonNoteNodeData,
  type SubtopicNodeData,
  type TopicNodeData,
  type TopicPriority,
} from '../../lib/roadmap-flow-layout';
import { t, type Lang } from '../../i18n/ui';

interface FlowActionsContextValue {
  onToggleSection: (sectionId: string) => void;
  onSelectTopic: (topic: RoadmapTopic, sectionTitle: string) => void;
  onSelectSubtopic: (
    child: RoadmapChildTopic,
    sectionTitle: string,
    parentTopic: RoadmapTopic,
  ) => void;
  lang: Lang;
}

const FlowActionsContext = createContext<FlowActionsContextValue>({
  onToggleSection: () => {},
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

function priorityDotColor(priority: TopicPriority): string {
  if (priority === 'alternative') return '#10B981';
  if (priority === 'optional') return '#94A3B8';
  return '#A78BFA';
}

function renderStatusRight(status: FlowNodeStatus, priority: TopicPriority) {
  if (status === 'done') {
    return <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />;
  }
  if (status === 'learning') {
    return <Clock className="h-3.5 w-3.5 shrink-0 text-cyan-400" />;
  }
  if (status === 'skip') {
    return <SkipForward className="h-3.5 w-3.5 shrink-0 text-zinc-500" />;
  }
  return (
    <span
      className="h-2 w-2 shrink-0 rounded-full"
      style={{ backgroundColor: priorityDotColor(priority) }}
      aria-hidden="true"
    />
  );
}

const MilestoneNode = memo(function MilestoneNode({ data }: NodeProps) {
  const d = data as unknown as MilestoneNodeData;
  const { onToggleSection } = useContext(FlowActionsContext);

  return (
    <div
      className="pointer-events-auto"
      style={{ width: FLOW_CONSTANTS.MILESTONE_W }}
    >
      <Handle id="spine-in" type="target" position={Position.Top} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="branch-left" type="source" position={Position.Left} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="branch-right" type="source" position={Position.Right} style={HIDDEN_HANDLE_STYLE} />

      <button
        type="button"
        onClick={() => onToggleSection(d.sectionId)}
        aria-expanded={!d.collapsed}
        className="nodrag nopan flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-violet-300/60 bg-gradient-to-r from-violet-600 to-indigo-600 px-3.5 py-2.5 text-left shadow-[0_10px_28px_rgba(139,92,246,0.38)] transition-colors hover:from-violet-500 hover:to-indigo-500"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded-md bg-white/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
            {String(d.index + 1).padStart(2, '0')}
          </span>
          <span className="truncate text-[13px] font-bold tracking-tight text-white">
            {d.title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-full bg-black/25 px-2 py-0.5 font-mono text-[10px] font-semibold text-white/95 tabular-nums">
            {d.done}/{d.total}
          </span>
          {d.collapsed ? (
            <ChevronRight className="h-4 w-4 text-white/85" />
          ) : (
            <ChevronDown className="h-4 w-4 text-white/85" />
          )}
        </div>
      </button>

      <Handle id="spine-out" type="source" position={Position.Bottom} style={HIDDEN_HANDLE_STYLE} />
    </div>
  );
});

const TopicNode = memo(function TopicNode({ data }: NodeProps) {
  const d = data as unknown as TopicNodeData;
  const { onSelectTopic } = useContext(FlowActionsContext);

  const surfaceClass =
    d.status === 'done'
      ? 'border-emerald-400/65 bg-emerald-950/35 hover:border-emerald-300'
      : d.status === 'learning'
        ? 'border-cyan-400/65 bg-cyan-950/35 hover:border-cyan-300'
        : d.status === 'skip'
          ? 'border-zinc-700/70 bg-zinc-900/65 opacity-70 hover:opacity-100'
          : d.priority === 'optional'
            ? 'border-dashed border-white/20 bg-[#101324] hover:border-violet-400/70'
            : 'border-white/15 bg-[#121528] hover:border-cyan-400/75';

  return (
    <div
      className="pointer-events-auto"
      style={{ width: d.width }}
    >
      <Handle id="in-top" type="target" position={Position.Top} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="in-left" type="target" position={Position.Left} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="in-right" type="target" position={Position.Right} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="sub-left" type="source" position={Position.Left} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="sub-right" type="source" position={Position.Right} style={HIDDEN_HANDLE_STYLE} />

      <button
        type="button"
        data-testid={`roadmap-node-${d.topic.id}`}
        onClick={() => onSelectTopic(d.topic, d.sectionTitle)}
        className={`nodrag nopan flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-colors duration-150 hover:bg-[#191E38] ${surfaceClass} ${
          d.selected ? 'ring-2 ring-cyan-400' : ''
        }`}
      >
        <span className="min-w-0 flex-1 text-[12px] font-medium leading-tight text-zinc-100">
          {d.title}
        </span>
        {renderStatusRight(d.status, d.priority)}
      </button>
    </div>
  );
});

const SubtopicNode = memo(function SubtopicNode({ data }: NodeProps) {
  const d = data as unknown as SubtopicNodeData;
  const { onSelectSubtopic } = useContext(FlowActionsContext);

  const surfaceClass =
    d.status === 'done'
      ? 'border-emerald-400/60 bg-emerald-950/30'
      : d.status === 'learning'
        ? 'border-cyan-400/60 bg-cyan-950/30'
        : d.status === 'skip'
          ? 'border-zinc-700/60 bg-zinc-900/50 opacity-65'
          : 'border-dashed border-white/20 bg-[#0C0E1D] hover:border-violet-400/70';

  return (
    <div
      className="pointer-events-auto"
      style={{ width: FLOW_CONSTANTS.SUBTOPIC_W }}
    >
      <Handle id="in-left" type="target" position={Position.Left} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="in-right" type="target" position={Position.Right} style={HIDDEN_HANDLE_STYLE} />

      <button
        type="button"
        data-testid={`roadmap-subnode-${d.child.id}`}
        onClick={() => onSelectSubtopic(d.child, d.sectionTitle, d.parentTopic)}
        className={`nodrag nopan flex min-h-[34px] w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors hover:bg-[#161930] ${surfaceClass} ${
          d.selected ? 'ring-2 ring-cyan-400' : ''
        }`}
      >
        <span className="line-clamp-2 text-[11px] font-medium leading-tight text-zinc-200">
          {d.title}
        </span>
        {renderStatusRight(d.status, d.optional ? 'optional' : 'core')}
      </button>
    </div>
  );
});

const SimonNoteNode = memo(function SimonNoteNode({ data }: NodeProps) {
  const d = data as unknown as SimonNoteNodeData;
  const { lang } = useContext(FlowActionsContext);

  return (
    <div
      className="pointer-events-auto"
      style={{ width: FLOW_CONSTANTS.SIMON_NOTE_W }}
    >
      <Handle id="in-left" type="target" position={Position.Left} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="in-right" type="target" position={Position.Right} style={HIDDEN_HANDLE_STYLE} />

      <div className="nodrag nopan rounded-2xl border border-dashed border-violet-400/50 bg-[#17122E]/95 p-3.5 text-left shadow-[0_12px_32px_rgba(139,92,246,0.18)]">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-violet-500 to-cyan-400 font-mono text-[9px] font-bold text-white">
            SK
          </span>
          <span className="font-mono text-[10px] font-bold tracking-wider text-violet-200 uppercase">
            {t(lang, 'roadmap.simonNote')}
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-zinc-200/90">
          {d.note}
        </p>
        {d.projectsHref && (d.projectsCount ?? 0) > 0 && (
          <a
            href={d.projectsHref}
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/20 hover:text-white"
          >
            <FolderGit2 className="h-3 w-3" />
            {t(lang, 'roadmap.openProjects')} ({d.projectsCount})
          </a>
        )}
      </div>
    </div>
  );
});

const NODE_TYPES: NodeTypes = {
  milestone: MilestoneNode,
  topic: TopicNode,
  subtopic: SubtopicNode,
  simonNote: SimonNoteNode,
};

export interface RoadmapFlowCanvasProps {
  slug?: string;
  tree: RoadmapTree;
  lang: Lang;
  progress: Record<string, FlowNodeStatus>;
  selectedNodeId?: string | null;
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
  projectsCount = 0,
  projectsHref,
  onSelectTopic,
  onSelectSubtopic,
  onPrefetchContent,
}: RoadmapFlowCanvasProps) {
  const { fitView, setCenter } = useReactFlow();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [collapsedSections, setCollapsedSections] = useState<
    Record<string, boolean>
  >({});
  const [indexOpen, setIndexOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const onToggleSection = useCallback((sectionId: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  }, []);

  const { nodes, edges, sectionIndex } = useMemo(
    () =>
      buildRoadmapFlow({
        slug,
        tree,
        lang,
        progress,
        collapsedSections,
        selectedNodeId,
        projectsCount,
        projectsHref,
      }),
    [slug, tree, lang, progress, collapsedSections, selectedNodeId, projectsCount, projectsHref],
  );

  const allCollapsed =
    sectionIndex.length > 0 && sectionIndex.every((s) => s.collapsed);

  const focusModuleOne = useCallback(() => {
    const first = sectionIndex[0];
    if (!first) return;
    setCenter(0, first.y + 185, { zoom: 0.9, duration: 420 });
  }, [sectionIndex, setCenter]);

  const toggleAllSections = () => {
    if (allCollapsed) {
      setCollapsedSections({});
      window.setTimeout(() => focusModuleOne(), 60);
    } else {
      const next: Record<string, boolean> = {};
      for (const s of tree.sections) next[s.id] = true;
      setCollapsedSections(next);
      window.setTimeout(() => fitView({ padding: 0.2, duration: 350 }), 60);
    }
  };

  const jumpToSection = (sectionId: string, y: number, collapsed: boolean) => {
    if (collapsed) {
      setCollapsedSections((prev) => ({ ...prev, [sectionId]: false }));
      window.setTimeout(() => {
        setCenter(0, y + 150, { zoom: 0.9, duration: 420 });
      }, 60);
    } else {
      setCenter(0, y + 150, { zoom: 0.9, duration: 420 });
    }
    setIndexOpen(false);
  };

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
    () => ({ onToggleSection, onSelectTopic, onSelectSubtopic, lang }),
    [onToggleSection, onSelectTopic, onSelectSubtopic, lang],
  );

  const handleInit = useCallback(
    (rf: {
      setCenter: (
        x: number,
        y: number,
        opts?: { zoom?: number; duration?: number },
      ) => void;
    }) => {
      window.requestAnimationFrame(() => {
        rf.setCenter(0, 210, { zoom: 0.9, duration: 0 });
      });
    },
    [],
  );

  return (
    <FlowActionsContext.Provider value={actionsValue}>
      <div
        ref={containerRef}
        onPointerEnter={onPrefetchContent}
        className={`relative w-full overflow-hidden rounded-3xl border border-white/[0.09] bg-[#070812] shadow-[0_24px_70px_rgba(0,0,0,0.55)] ${
          isFullscreen
            ? 'fixed inset-0 z-[9995] h-screen rounded-none border-none'
            : 'h-[78vh] min-h-[560px] max-h-[860px]'
        }`}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          defaultViewport={{ x: 600, y: 24, zoom: 0.9 }}
          onInit={handleInit}
          minZoom={0.25}
          maxZoom={1.7}
          nodesDraggable={false}
          nodesConnectable={false}
          panOnScroll={false}
          zoomOnScroll={true}
          proOptions={{ hideAttribution: true }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1}
            color="rgba(139, 92, 246, 0.2)"
          />
          <Controls showInteractive={false} position="bottom-left" />
          <MiniMap
            className="hidden sm:block"
            position="bottom-right"
            pannable
            zoomable
            maskColor="rgba(6, 7, 15, 0.72)"
            nodeColor={(n) => {
              if (n.type === 'milestone') return '#8B5CF6';
              if (n.type === 'simonNote') return '#A78BFA';
              const st = (n.data as { status?: FlowNodeStatus })?.status;
              if (st === 'done') return '#10B981';
              if (st === 'learning') return '#22D3EE';
              if (st === 'skip') return '#52525B';
              return '#334155';
            }}
          />
        </ReactFlow>

        {/* Top-left: Moduli & Legenda */}
        <div className="absolute top-3 left-3 z-20 flex flex-col items-start gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIndexOpen((o) => !o);
                setLegendOpen(false);
              }}
              aria-expanded={indexOpen}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-white/[0.12] bg-[#090A14]/92 px-3.5 py-2 font-mono text-[11px] font-semibold text-zinc-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white"
            >
              <Layers className="h-3.5 w-3.5 text-cyan-400" />
              <span>
                {t(lang, 'roadmap.modulesIndex')} ({sectionIndex.length})
              </span>
            </button>

            <button
              type="button"
              data-testid="map-legend-toggle"
              onClick={() => {
                setLegendOpen((o) => !o);
                setIndexOpen(false);
              }}
              aria-expanded={legendOpen}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#090A14]/92 px-3 py-2 font-mono text-[11px] font-semibold text-zinc-300 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-white"
            >
              <Info className="h-3.5 w-3.5 text-violet-300" />
              <span>{t(lang, 'roadmap.legend')}</span>
            </button>
          </div>

          {indexOpen && (
            <div className="max-h-[52vh] w-64 overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#090A14]/95 p-2 shadow-2xl backdrop-blur-xl">
              {sectionIndex.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => jumpToSection(sec.id, sec.y, sec.collapsed)}
                  className="flex min-h-[40px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs text-zinc-300 transition-colors hover:bg-violet-500/20 hover:text-white"
                >
                  <span className="truncate">
                    <span className="mr-1.5 font-mono text-[10px] text-violet-400">
                      {String(sec.index + 1).padStart(2, '0')}
                    </span>
                    {sec.title}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-zinc-400 tabular-nums">
                    {sec.done}/{sec.total}
                  </span>
                </button>
              ))}
            </div>
          )}

          {legendOpen && (
            <div
              data-testid="map-legend-panel"
              className="w-60 space-y-2 rounded-2xl border border-white/[0.12] bg-[#090A14]/95 p-3.5 text-[11px] text-zinc-300 shadow-2xl backdrop-blur-xl"
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
                <span>{t(lang, 'roadmap.priorityCore')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span>{t(lang, 'roadmap.priorityAlt')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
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

        {/* Top-right: Focus Modulo 01 / Espandi-Comprimi / Schermo intero */}
        <div className="absolute top-3 right-3 z-20 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            data-testid="map-focus-start-btn"
            onClick={focusModuleOne}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#090A14]/92 px-3 py-2 font-mono text-[11px] font-semibold text-zinc-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white"
          >
            <Crosshair className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden md:inline">
              {t(lang, 'roadmap.focusStart')}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleAllSections}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#090A14]/92 px-3 py-2 font-mono text-[11px] font-semibold text-zinc-200 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-white"
          >
            <UnfoldVertical className="h-3.5 w-3.5 text-violet-300" />
            <span className="hidden lg:inline">
              {allCollapsed
                ? t(lang, 'roadmap.expandAll')
                : t(lang, 'roadmap.collapseAll')}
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
            className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl border border-white/[0.12] bg-[#090A14]/92 p-2 text-zinc-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 text-cyan-400" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5 text-cyan-400" />
            )}
          </button>
        </div>
      </div>
    </FlowActionsContext.Provider>
  );
}

export function RoadmapFlowCanvas(props: RoadmapFlowCanvasProps) {
  return (
    <ReactFlowProvider>
      <RoadmapFlowInner {...props} />
    </ReactFlowProvider>
  );
}
