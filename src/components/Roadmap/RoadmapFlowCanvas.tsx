import React, { createContext, memo, useCallback, useContext, useMemo, useState } from 'react';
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
  Circle,
  Clock,
  Layers,
  Maximize2,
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
  type SubtopicNodeData,
  type TopicNodeData,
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

function renderStatusIcon(status: FlowNodeStatus, size = 'h-4 w-4') {
  if (status === 'done') {
    return <CheckCircle2 className={`${size} shrink-0 text-emerald-400`} />;
  }
  if (status === 'learning') {
    return <Clock className={`${size} shrink-0 text-cyan-400`} />;
  }
  if (status === 'skip') {
    return <SkipForward className={`${size} shrink-0 text-zinc-500`} />;
  }
  return <Circle className={`${size} shrink-0 text-zinc-600`} />;
}

const MilestoneNode = memo(function MilestoneNode({ data }: NodeProps) {
  const d = data as unknown as MilestoneNodeData;
  const { onToggleSection } = useContext(FlowActionsContext);
  const pct = d.total > 0 ? Math.round((d.done / d.total) * 100) : 0;

  return (
    <div className="pointer-events-auto" style={{ width: FLOW_CONSTANTS.MILESTONE_W }}>
      <Handle
        id="spine-in"
        type="target"
        position={Position.Top}
        style={{ background: '#8B5CF6', border: 'none', width: 7, height: 7 }}
      />
      <Handle
        id="branch-left"
        type="source"
        position={Position.Left}
        style={{ background: '#8B5CF6', border: 'none', width: 7, height: 7 }}
      />
      <Handle
        id="branch-right"
        type="source"
        position={Position.Right}
        style={{ background: '#22D3EE', border: 'none', width: 7, height: 7 }}
      />

      <button
        type="button"
        onClick={() => onToggleSection(d.sectionId)}
        aria-expanded={!d.collapsed}
        className="nodrag nopan flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-2xl border border-violet-400/45 bg-[#0F1120]/95 px-4 py-3 text-left shadow-[0_12px_32px_rgba(139,92,246,0.22)] transition-colors hover:border-cyan-400/60"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="shrink-0 rounded-lg bg-violet-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-violet-300">
            {String(d.index + 1).padStart(2, '0')}
          </span>
          <span className="truncate text-xs font-bold tracking-wide text-white">
            {d.title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
              pct === 100
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-white/[0.08] text-zinc-300'
            }`}
          >
            {d.done}/{d.total}
          </span>
          {d.collapsed ? (
            <ChevronRight className="h-4 w-4 text-zinc-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-cyan-400" />
          )}
        </div>
      </button>

      <Handle
        id="spine-out"
        type="source"
        position={Position.Bottom}
        style={{ background: '#22D3EE', border: 'none', width: 7, height: 7 }}
      />
    </div>
  );
});

const TopicNode = memo(function TopicNode({ data }: NodeProps) {
  const d = data as unknown as TopicNodeData;
  const { onSelectTopic, lang } = useContext(FlowActionsContext);

  const surfaceClass =
    d.status === 'done'
      ? 'border-emerald-400/55 bg-emerald-950/30 hover:border-emerald-300'
      : d.status === 'learning'
        ? 'border-cyan-400/55 bg-cyan-950/30 hover:border-cyan-300'
        : d.status === 'skip'
          ? 'border-zinc-700/70 bg-zinc-900/60 opacity-70 hover:opacity-100'
          : d.optional
            ? 'border-dashed border-zinc-500/60 bg-[#0F1120]/90 hover:border-violet-400/70'
            : 'border-white/[0.14] bg-[#0F1120]/95 hover:border-cyan-400/60';

  return (
    <div className="pointer-events-auto" style={{ width: FLOW_CONSTANTS.TOPIC_W }}>
      <Handle
        id="in-left"
        type="target"
        position={Position.Left}
        style={{ background: '#22D3EE', border: 'none', width: 6, height: 6 }}
      />
      <Handle
        id="in-right"
        type="target"
        position={Position.Right}
        style={{ background: '#8B5CF6', border: 'none', width: 6, height: 6 }}
      />
      <Handle
        id="sub-left"
        type="source"
        position={Position.Left}
        style={{
          background: '#64748B',
          border: 'none',
          width: 5,
          height: 5,
          opacity: d.childCount > 0 ? 1 : 0,
        }}
      />
      <Handle
        id="sub-right"
        type="source"
        position={Position.Right}
        style={{
          background: '#64748B',
          border: 'none',
          width: 5,
          height: 5,
          opacity: d.childCount > 0 ? 1 : 0,
        }}
      />

      <button
        type="button"
        data-testid={`roadmap-node-${d.topic.id}`}
        onClick={() => onSelectTopic(d.topic, d.sectionTitle)}
        className={`nodrag nopan flex w-full cursor-pointer flex-col gap-1.5 rounded-2xl border p-3.5 text-left shadow-[0_10px_28px_rgba(0,0,0,0.45)] transition-colors duration-150 hover:bg-[#14172B] ${surfaceClass} ${
          d.selected ? 'ring-2 ring-cyan-400' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-[13px] font-semibold leading-snug text-zinc-100">
            {d.title}
          </span>
          {renderStatusIcon(d.status)}
        </div>

        {(d.optional || d.childCount > 0) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {d.optional && (
              <span className="rounded-full border border-zinc-600/50 bg-zinc-800/70 px-2 py-0.5 font-mono text-[9px] text-zinc-400 uppercase">
                {t(lang, 'roadmap.optional')}
              </span>
            )}
            {d.childCount > 0 && (
              <span className="rounded-full border border-violet-400/25 bg-violet-500/10 px-2 py-0.5 font-mono text-[9px] font-semibold text-violet-300">
                {d.childCount}{' '}
                {lang === 'en'
                  ? d.childCount === 1
                    ? 'sub-topic'
                    : 'sub-topics'
                  : d.childCount === 1
                    ? 'dettaglio'
                    : 'dettagli'}
              </span>
            )}
          </div>
        )}
      </button>
    </div>
  );
});

const SubtopicNode = memo(function SubtopicNode({ data }: NodeProps) {
  const d = data as unknown as SubtopicNodeData;
  const { onSelectSubtopic } = useContext(FlowActionsContext);

  const surfaceClass =
    d.status === 'done'
      ? 'border-emerald-400/55 bg-emerald-950/25'
      : d.status === 'learning'
        ? 'border-cyan-400/55 bg-cyan-950/25'
        : d.status === 'skip'
          ? 'border-zinc-700/60 bg-zinc-900/50 opacity-65'
          : 'border-dashed border-white/[0.18] bg-[#090A14]/92 hover:border-violet-400/60';

  return (
    <div className="pointer-events-auto" style={{ width: FLOW_CONSTANTS.SUBTOPIC_W }}>
      <Handle
        id="in-left"
        type="target"
        position={Position.Left}
        style={{ background: '#64748B', border: 'none', width: 5, height: 5 }}
      />
      <Handle
        id="in-right"
        type="target"
        position={Position.Right}
        style={{ background: '#64748B', border: 'none', width: 5, height: 5 }}
      />

      <button
        type="button"
        data-testid={`roadmap-subnode-${d.child.id}`}
        onClick={() => onSelectSubtopic(d.child, d.sectionTitle, d.parentTopic)}
        className={`nodrag nopan flex min-h-[42px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors hover:bg-[#0F1120] ${surfaceClass} ${
          d.selected ? 'ring-2 ring-cyan-400' : ''
        }`}
      >
        <span className="line-clamp-2 text-[11px] font-medium leading-tight text-zinc-200">
          {d.title}
        </span>
        {renderStatusIcon(d.status, 'h-3.5 w-3.5')}
      </button>
    </div>
  );
});

const NODE_TYPES: NodeTypes = {
  milestone: MilestoneNode,
  topic: TopicNode,
  subtopic: SubtopicNode,
};

export interface RoadmapFlowCanvasProps {
  tree: RoadmapTree;
  lang: Lang;
  progress: Record<string, FlowNodeStatus>;
  selectedNodeId?: string | null;
  onSelectTopic: (topic: RoadmapTopic, sectionTitle: string) => void;
  onSelectSubtopic: (
    child: RoadmapChildTopic,
    sectionTitle: string,
    parentTopic: RoadmapTopic,
  ) => void;
  onPrefetchContent?: () => void;
}

function RoadmapFlowInner({
  tree,
  lang,
  progress,
  selectedNodeId = null,
  onSelectTopic,
  onSelectSubtopic,
  onPrefetchContent,
}: RoadmapFlowCanvasProps) {
  const { fitView, setCenter } = useReactFlow();
  const [collapsedSections, setCollapsedSections] = useState<
    Record<string, boolean>
  >({});
  const [indexOpen, setIndexOpen] = useState(false);

  const onToggleSection = useCallback((sectionId: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  }, []);

  const { nodes, edges, sectionIndex } = useMemo(
    () =>
      buildRoadmapFlow({
        tree,
        lang,
        progress,
        collapsedSections,
        selectedNodeId,
      }),
    [tree, lang, progress, collapsedSections, selectedNodeId],
  );

  const allCollapsed =
    sectionIndex.length > 0 && sectionIndex.every((s) => s.collapsed);

  const toggleAllSections = () => {
    if (allCollapsed) {
      setCollapsedSections({});
    } else {
      const next: Record<string, boolean> = {};
      for (const s of tree.sections) next[s.id] = true;
      setCollapsedSections(next);
    }
    window.setTimeout(() => fitView({ padding: 0.18, duration: 350 }), 60);
  };

  const jumpToSection = (sectionId: string, y: number, collapsed: boolean) => {
    if (collapsed) {
      setCollapsedSections((prev) => ({ ...prev, [sectionId]: false }));
      window.setTimeout(() => {
        setCenter(0, y + 140, { zoom: 0.9, duration: 450 });
      }, 60);
    } else {
      setCenter(0, y + 140, { zoom: 0.9, duration: 450 });
    }
    setIndexOpen(false);
  };

  const actionsValue = useMemo(
    () => ({ onToggleSection, onSelectTopic, onSelectSubtopic, lang }),
    [onToggleSection, onSelectTopic, onSelectSubtopic, lang],
  );

  const handleInit = useCallback(
    (rf: {
      fitView: (opts?: { padding?: number; duration?: number }) => void;
      setCenter: (
        x: number,
        y: number,
        opts?: { zoom?: number; duration?: number },
      ) => void;
    }) => {
      window.requestAnimationFrame(() => {
        if (nodes.length <= 12) {
          rf.fitView({ padding: 0.22, duration: 0 });
        } else {
          rf.setCenter(0, 220, { zoom: 0.84, duration: 0 });
        }
      });
    },
    [nodes.length],
  );

  return (
    <FlowActionsContext.Provider value={actionsValue}>
      <div
        onPointerEnter={onPrefetchContent}
        className="relative h-[74vh] min-h-[540px] max-h-[820px] w-full overflow-hidden rounded-3xl border border-white/[0.08] bg-[#06070F] shadow-[0_24px_70px_rgba(0,0,0,0.55)]"
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          defaultViewport={{ x: 580, y: 24, zoom: 0.84 }}
          onInit={handleInit}
          minZoom={0.22}
          maxZoom={1.65}
          nodesDraggable={false}
          nodesConnectable={false}
          panOnScroll={false}
          zoomOnScroll={true}
          proOptions={{ hideAttribution: false }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1}
            color="rgba(139, 92, 246, 0.22)"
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
              const st = (n.data as { status?: FlowNodeStatus })?.status;
              if (st === 'done') return '#10B981';
              if (st === 'learning') return '#22D3EE';
              if (st === 'skip') return '#52525B';
              return n.type === 'subtopic' ? '#334155' : '#475569';
            }}
          />
        </ReactFlow>

        {/* Top-left floating Module Index */}
        <div className="absolute top-3 left-3 z-20 flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={() => setIndexOpen((o) => !o)}
            aria-expanded={indexOpen}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-white/[0.12] bg-[#090A14]/92 px-3.5 py-2 font-mono text-[11px] font-semibold text-zinc-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white"
          >
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            <span>
              {t(lang, 'roadmap.modulesIndex')} ({sectionIndex.length})
            </span>
          </button>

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
        </div>

        {/* Top-right floating toolbar */}
        <div className="absolute top-3 right-3 z-20 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={toggleAllSections}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#090A14]/92 px-3 py-2 font-mono text-[11px] font-semibold text-zinc-200 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-white"
          >
            <UnfoldVertical className="h-3.5 w-3.5 text-violet-300" />
            <span className="hidden sm:inline">
              {allCollapsed
                ? t(lang, 'roadmap.expandAll')
                : t(lang, 'roadmap.collapseAll')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => fitView({ padding: 0.16, duration: 400 })}
            title={t(lang, 'roadmap.zoomReset')}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#090A14]/92 px-3 py-2 font-mono text-[11px] font-semibold text-zinc-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white"
          >
            <Maximize2 className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">
              {t(lang, 'roadmap.zoomReset')}
            </span>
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
