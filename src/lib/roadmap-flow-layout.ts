import type {
  RoadmapChildTopic,
  RoadmapTopic,
  RoadmapTree,
} from './roadmap-schema';
import { getSectionPersonalNote } from '../data/personal-notes';
import type { Lang } from '../i18n/ui';

export type FlowNodeStatus = 'done' | 'learning' | 'skip' | undefined;
export type TopicPriority = 'core' | 'standard' | 'optional';
export type PhaseAccent = 'violet' | 'cyan' | 'emerald' | 'indigo';
export type ActivePhaseValue = number | 'all';

export interface PhaseGroup {
  index: number;
  accent: PhaseAccent;
  startMod: number;
  endMod: number;
  labelIt: string;
  labelEn: string;
  sectionIds: string[];
}

export interface RegionTopicItem {
  topic: RoadmapTopic;
  title: string;
  status: FlowNodeStatus;
  priority: TopicPriority;
  hasDiagram?: boolean;
  children: Array<{
    child: RoadmapChildTopic;
    title: string;
    status: FlowNodeStatus;
  }>;
}

export interface RegionNodeData extends Record<string, unknown> {
  sectionId: string;
  sectionIndex: number;
  sectionTitle: string;
  phaseIndex: number;
  accent: PhaseAccent;
  done: number;
  total: number;
  topics: RegionTopicItem[];
  personalNote?: string;
  projectsCount?: number;
  projectsHref?: string;
  selectedNodeId?: string | null;
}

export interface FlowNode {
  id: string;
  type: 'region';
  position: { x: number; y: number };
  data: RegionNodeData;
  draggable?: boolean;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  type: 'smoothstep';
  animated?: boolean;
  style: {
    stroke: string;
    strokeWidth: number;
    opacity?: number;
  };
}

export interface BuiltPhasedRoadmap {
  phases: PhaseGroup[];
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export const PHASE_ACCENTS: Record<
  PhaseAccent,
  { stroke: string; headerBg: string; border: string; badge: string; bar: string }
> = {
  violet: {
    stroke: '#8B5CF6',
    headerBg: 'from-violet-600/35 to-indigo-600/20',
    border: 'border-violet-400/40',
    badge: 'bg-violet-500/25 text-violet-200 border-violet-400/40',
    bar: 'from-violet-500 to-indigo-400',
  },
  cyan: {
    stroke: '#22D3EE',
    headerBg: 'from-cyan-600/30 to-sky-600/15',
    border: 'border-cyan-400/40',
    badge: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
    bar: 'from-cyan-400 to-sky-400',
  },
  emerald: {
    stroke: '#10B981',
    headerBg: 'from-emerald-600/30 to-teal-600/15',
    border: 'border-emerald-400/40',
    badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    bar: 'from-emerald-400 to-teal-400',
  },
  indigo: {
    stroke: '#6366F1',
    headerBg: 'from-indigo-600/35 to-violet-600/20',
    border: 'border-indigo-400/40',
    badge: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/40',
    bar: 'from-indigo-400 to-violet-400',
  },
};

const ACCENT_ORDER: PhaseAccent[] = ['violet', 'cyan', 'emerald', 'indigo'];

export const REGION_CONSTANTS = {
  REGION_W: 368,
  COL_GAP: 48,
  ROW_GAP: 80,
  MODULES_PER_PHASE: 3,
} as const;

export interface FlowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface InitialViewportParams {
  bounds: FlowBounds;
  containerWidth: number;
  containerHeight: number;
  isMobile: boolean;
  firstNodeBounds?: FlowBounds;
  padding?: number;
}

export interface InitialViewportResult {
  mode: 'fit' | 'reading';
  viewport: { x: number; y: number; zoom: number };
  fitZoom: number;
}

export const FLOW_VIEWPORT_CONFIG = {
  MIN_ZOOM: 0.15,
  MAX_FIT_ZOOM: 1.1,
  DESKTOP_MIN_READABLE_ZOOM: 0.8,
  MOBILE_MIN_READABLE_ZOOM: 0.6,
  DESKTOP_READING_ZOOM: 0.88,
  MOBILE_READING_ZOOM: 0.7,
  TOP_MARGIN: 24,
  FIT_PADDING: 0.1,
} as const;

/**
 * Pure helper that computes a readable initial viewport for @xyflow/react.
 * - Compact graphs that fit comfortably (>= 0.8 desktop / >= 0.6 mobile) are centered cleanly.
 * - Large/tall/wide graphs open at a comfortable reading zoom (~0.88 desktop / ~0.70 mobile),
 *   centered on the spine (or first module on narrow mobile viewports) and aligned near the top.
 */
export function computeInitialFlowViewport({
  bounds,
  containerWidth,
  containerHeight,
  isMobile,
  firstNodeBounds,
  padding = FLOW_VIEWPORT_CONFIG.FIT_PADDING,
}: InitialViewportParams): InitialViewportResult {
  const safeContainerW = Math.max(containerWidth, 240);
  const safeContainerH = Math.max(containerHeight, 240);
  const safeW = Math.max(bounds.width, 1);
  const safeH = Math.max(bounds.height, 1);

  const denomW = safeW * (1 + padding * 2);
  const denomH = safeH * (1 + padding * 2);
  const rawFitZoom = Math.min(
    safeContainerW / denomW,
    safeContainerH / denomH,
    FLOW_VIEWPORT_CONFIG.MAX_FIT_ZOOM,
  );
  const fitZoom = Math.max(FLOW_VIEWPORT_CONFIG.MIN_ZOOM, rawFitZoom);

  const minReadableZoom = isMobile
    ? FLOW_VIEWPORT_CONFIG.MOBILE_MIN_READABLE_ZOOM
    : FLOW_VIEWPORT_CONFIG.DESKTOP_MIN_READABLE_ZOOM;

  if (fitZoom >= minReadableZoom) {
    const zoom = Number(
      Math.min(1.05, Math.max(minReadableZoom, fitZoom)).toFixed(3),
    );
    const x = (safeContainerW - safeW * zoom) / 2 - bounds.x * zoom;
    const y = (safeContainerH - safeH * zoom) / 2 - bounds.y * zoom;
    return {
      mode: 'fit',
      viewport: {
        x: Math.round(x),
        y: Math.round(y),
        zoom,
      },
      fitZoom: Number(fitZoom.toFixed(3)),
    };
  }

  const readingZoom = isMobile
    ? FLOW_VIEWPORT_CONFIG.MOBILE_READING_ZOOM
    : FLOW_VIEWPORT_CONFIG.DESKTOP_READING_ZOOM;

  let x: number;
  if (safeW * readingZoom <= safeContainerW) {
    // Center entire spine horizontally
    x = (safeContainerW - safeW * readingZoom) / 2 - bounds.x * readingZoom;
  } else {
    // Align horizontally to the first module/column so Mod. 01 is immediately readable
    const anchor = firstNodeBounds ?? {
      x: bounds.x,
      y: bounds.y,
      width: REGION_CONSTANTS.REGION_W,
      height: safeH,
    };
    x =
      (safeContainerW - anchor.width * readingZoom) / 2 -
      anchor.x * readingZoom;
  }

  const topAnchorY = firstNodeBounds ? firstNodeBounds.y : bounds.y;
  const y = FLOW_VIEWPORT_CONFIG.TOP_MARGIN - topAnchorY * readingZoom;

  return {
    mode: 'reading',
    viewport: {
      x: Math.round(x),
      y: Math.round(y),
      zoom: readingZoom,
    },
    fitZoom: Number(fitZoom.toFixed(3)),
  };
}

export function isViewportAlreadyFitted(
  currentZoom: number,
  fitZoom: number,
  tolerance = 0.045,
): boolean {
  return Math.abs(currentZoom - fitZoom) <= tolerance;
}

export function buildPhaseGroups(tree: RoadmapTree): PhaseGroup[] {
  const phases: PhaseGroup[] = [];
  const total = tree.sections.length;
  const perPhase = REGION_CONSTANTS.MODULES_PER_PHASE;

  for (let i = 0; i < total; i += perPhase) {
    const slice = tree.sections.slice(i, i + perPhase);
    const pIdx = phases.length;
    const startMod = i + 1;
    const endMod = i + slice.length;
    const modRange =
      startMod === endMod
        ? `Mod. ${String(startMod).padStart(2, '0')}`
        : `Mod. ${String(startMod).padStart(2, '0')}–${String(endMod).padStart(2, '0')}`;

    phases.push({
      index: pIdx,
      accent: ACCENT_ORDER[pIdx % ACCENT_ORDER.length],
      startMod,
      endMod,
      labelIt: `Fase ${pIdx + 1} · ${modRange}`,
      labelEn: `Phase ${pIdx + 1} · ${modRange}`,
      sectionIds: slice.map((s) => s.id),
    });
  }

  return phases;
}

function estimateRegionHeight(
  topicCount: number,
  childCount: number,
  hasNote: boolean,
): number {
  const headerH = 108;
  const topicsH = topicCount * 52;
  const childrenH = childCount * 28;
  const noteH = hasNote ? 116 : 0;
  return headerH + topicsH + childrenH + noteH + 28;
}

function computeTopicPriorities(topics: RoadmapTopic[]): TopicPriority[] {
  const coreCap = topics.length <= 5 ? 2 : 3;
  let coreUsed = 0;

  // Count explicit core priorities first
  for (const t of topics) {
    if (t.priority === 'core') coreUsed++;
  }

  return topics.map((t) => {
    if (t.optional || t.priority === 'optional') return 'optional';
    if (t.priority === 'core') return 'core';
    if (t.priority === 'alternative') return 'standard';
    if (coreUsed < coreCap) {
      coreUsed++;
      return 'core';
    }
    return 'standard';
  });
}

export interface BuildRoadmapFlowParams {
  slug?: string;
  tree: RoadmapTree;
  lang: Lang;
  progress: Record<string, FlowNodeStatus>;
  activePhase?: ActivePhaseValue;
  selectedNodeId?: string | null;
  diagramTopicIds?: string[];
  projectsCount?: number;
  projectsHref?: string;
}

export function buildRoadmapFlow({
  slug = '',
  tree,
  lang,
  progress,
  activePhase = 0,
  selectedNodeId = null,
  diagramTopicIds = [],
  projectsCount = 0,
  projectsHref,
}: BuildRoadmapFlowParams): BuiltPhasedRoadmap {
  const diagramSet = new Set(diagramTopicIds);
  const phases = buildPhaseGroups(tree);
  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];

  const targetPhases =
    activePhase === 'all'
      ? phases
      : phases[Math.min(Math.max(0, activePhase), Math.max(0, phases.length - 1))]
        ? [phases[Math.min(Math.max(0, activePhase), Math.max(0, phases.length - 1))]]
        : [];

  let rowY = 24;
  let prevRowLastRegionId: string | null = null;

  for (const phase of targetPhases) {
    const sectionsInPhase = phase.sectionIds
      .map((id) => tree.sections.findIndex((s) => s.id === id))
      .filter((idx) => idx >= 0);

    let maxRowH = 260;
    let prevInRowId: string | null = null;

    sectionsInPhase.forEach((secIdx, colIdx) => {
      const sec = tree.sections[secIdx];
      const secTitle = sec.title[lang] || sec.title.it || sec.title.en;
      const priorities = computeTopicPriorities(sec.topics);
      let done = 0;
      let totalChildren = 0;

      const topics: RegionTopicItem[] = sec.topics.map((top, tIdx) => {
        const st = progress[top.id];
        if (st === 'done') done++;
        const ch = (top.children ?? []).map((c) => {
          totalChildren++;
          return {
            child: c,
            title: c.title[lang] || c.title.it || c.title.en,
            status: progress[c.id],
          };
        });
        return {
          topic: top,
          title: top.title[lang] || top.title.it || top.title.en,
          status: st,
          priority: priorities[tIdx],
          hasDiagram: diagramSet.has(top.id),
          children: ch,
        };
      });

      const personalNoteObj = slug
        ? getSectionPersonalNote(slug, secIdx, sec.personalNote)
        : sec.personalNote;
      const personalNote = personalNoteObj
        ? personalNoteObj[lang] || personalNoteObj.it || personalNoteObj.en
        : undefined;

      const estH = estimateRegionHeight(
        topics.length,
        totalChildren,
        Boolean(personalNote),
      );
      maxRowH = Math.max(maxRowH, estH);

      const nodeId = `region-${sec.id}`;
      nodes.push({
        id: nodeId,
        type: 'region',
        position: {
          x: colIdx * (REGION_CONSTANTS.REGION_W + REGION_CONSTANTS.COL_GAP),
          y: rowY,
        },
        data: {
          sectionId: sec.id,
          sectionIndex: secIdx,
          sectionTitle: secTitle,
          phaseIndex: phase.index,
          accent: phase.accent,
          done,
          total: topics.length,
          topics,
          personalNote,
          projectsCount: secIdx === 0 ? projectsCount : 0,
          projectsHref: secIdx === 0 ? projectsHref : undefined,
          selectedNodeId,
        },
        draggable: false,
      });

      const accentStroke = PHASE_ACCENTS[phase.accent].stroke;

      if (prevInRowId) {
        const prevSec = tree.sections[sectionsInPhase[colIdx - 1]];
        const prevDone = prevSec.topics.every((t) => progress[t.id] === 'done');
        edges.push({
          id: `edge-${prevInRowId}-${nodeId}`,
          source: prevInRowId,
          target: nodeId,
          sourceHandle: 'out-right',
          targetHandle: 'in-left',
          type: 'smoothstep',
          animated: !prevDone,
          style: {
            stroke: prevDone ? '#10B981' : accentStroke,
            strokeWidth: 2.5,
            opacity: 0.9,
          },
        });
      } else if (prevRowLastRegionId) {
        edges.push({
          id: `row-edge-${prevRowLastRegionId}-${nodeId}`,
          source: prevRowLastRegionId,
          target: nodeId,
          sourceHandle: 'out-bottom',
          targetHandle: 'in-top',
          type: 'smoothstep',
          style: {
            stroke: accentStroke,
            strokeWidth: 2,
            opacity: 0.6,
          },
        });
      }

      prevInRowId = nodeId;
    });

    prevRowLastRegionId = prevInRowId;
    rowY += maxRowH + REGION_CONSTANTS.ROW_GAP;
  }

  return { phases, nodes, edges };
}
