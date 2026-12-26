import type {
  RoadmapChildTopic,
  RoadmapTopic,
  RoadmapTree,
} from './roadmap-schema';
import { getSectionPersonalNote } from '../data/personal-notes';
import type { Lang } from '../i18n/ui';

export type FlowNodeStatus = 'done' | 'learning' | 'skip' | undefined;
export type TopicPriority = 'core' | 'alternative' | 'optional';

export interface MilestoneNodeData extends Record<string, unknown> {
  sectionId: string;
  index: number;
  title: string;
  done: number;
  total: number;
  collapsed: boolean;
}

export interface TopicNodeData extends Record<string, unknown> {
  topic: RoadmapTopic;
  sectionTitle: string;
  title: string;
  status: FlowNodeStatus;
  priority: TopicPriority;
  optional: boolean;
  childCount: number;
  width: number;
  selected: boolean;
}

export interface SubtopicNodeData extends Record<string, unknown> {
  child: RoadmapChildTopic;
  parentTopic: RoadmapTopic;
  sectionTitle: string;
  title: string;
  status: FlowNodeStatus;
  optional: boolean;
  selected: boolean;
}

export interface SimonNoteNodeData extends Record<string, unknown> {
  sectionId: string;
  note: string;
  projectsCount?: number;
  projectsHref?: string;
}

export interface FlowNode {
  id: string;
  type: 'milestone' | 'topic' | 'subtopic' | 'simonNote';
  position: { x: number; y: number };
  data:
    | MilestoneNodeData
    | TopicNodeData
    | SubtopicNodeData
    | SimonNoteNodeData;
  draggable?: boolean;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  type: 'default' | 'smoothstep' | 'straight';
  animated?: boolean;
  style: {
    stroke: string;
    strokeWidth: number;
    strokeDasharray?: string;
    opacity?: number;
  };
}

export interface SectionJumpItem {
  id: string;
  index: number;
  title: string;
  y: number;
  done: number;
  total: number;
  collapsed: boolean;
}

export interface BuiltRoadmapFlow {
  nodes: FlowNode[];
  edges: FlowEdge[];
  sectionIndex: SectionJumpItem[];
}

export const FLOW_CONSTANTS = {
  CENTER_X: 0,
  MILESTONE_W: 296,
  MILESTONE_H: 52,
  INLINE_TOPIC_W: 215,
  INLINE_GAP_X: 20,
  FAN_TOPIC_W: 238,
  GRID_TOPIC_W: 210,
  GRID_GAP_X: 14,
  TOPIC_H: 42,
  TOPIC_GAP_Y: 10,
  SUBTOPIC_W: 186,
  SUBTOPIC_H: 34,
  SUBTOPIC_GAP_Y: 8,
  SIMON_NOTE_W: 256,
  SIMON_NOTE_H: 112,
  SECTION_HEADER_GAP: 34,
  SECTION_BOTTOM_GAP: 52,
} as const;

export function estimatePillHeight(title: string, width = 230): number {
  const charsPerLine = Math.max(18, Math.floor((width - 54) / 6.7));
  const lines = Math.max(1, Math.min(3, Math.ceil(title.length / charsPerLine)));
  return lines === 1 ? 40 : lines === 2 ? 54 : 68;
}

function getBranchEdgeStyle(
  status: FlowNodeStatus,
  priority: TopicPriority,
): { style: FlowEdge['style']; animated: boolean } {
  if (status === 'done') {
    return {
      style: { stroke: '#10B981', strokeWidth: 2.2, opacity: 0.95 },
      animated: false,
    };
  }
  if (status === 'learning') {
    return {
      style: { stroke: '#22D3EE', strokeWidth: 2.2, opacity: 0.95 },
      animated: true,
    };
  }
  if (status === 'skip') {
    return {
      style: {
        stroke: '#52525B',
        strokeWidth: 1.4,
        strokeDasharray: '4 5',
        opacity: 0.55,
      },
      animated: false,
    };
  }
  if (priority === 'alternative') {
    return {
      style: {
        stroke: '#10B981',
        strokeWidth: 1.6,
        strokeDasharray: '4 5',
        opacity: 0.62,
      },
      animated: false,
    };
  }
  if (priority === 'optional') {
    return {
      style: {
        stroke: '#64748B',
        strokeWidth: 1.5,
        strokeDasharray: '4 5',
        opacity: 0.62,
      },
      animated: false,
    };
  }
  return {
    style: {
      stroke: '#38BDF8',
      strokeWidth: 1.7,
      strokeDasharray: '4 5',
      opacity: 0.65,
    },
    animated: false,
  };
}

function getSubtopicEdgeStyle(status: FlowNodeStatus): FlowEdge['style'] {
  if (status === 'done') {
    return { stroke: '#10B981', strokeWidth: 1.8, strokeDasharray: '3 4', opacity: 0.9 };
  }
  if (status === 'learning') {
    return { stroke: '#22D3EE', strokeWidth: 1.8, strokeDasharray: '3 4', opacity: 0.9 };
  }
  if (status === 'skip') {
    return { stroke: '#52525B', strokeWidth: 1.3, strokeDasharray: '3 4', opacity: 0.5 };
  }
  return { stroke: '#64748B', strokeWidth: 1.4, strokeDasharray: '3 4', opacity: 0.6 };
}

function resolvePriority(
  topic: RoadmapTopic,
  isGridOption: boolean,
  indexInSection: number,
): TopicPriority {
  if (topic.priority) return topic.priority;
  if (topic.optional) return 'optional';
  if (isGridOption && indexInSection >= 2) return 'alternative';
  return 'core';
}

export interface BuildRoadmapFlowParams {
  slug?: string;
  tree: RoadmapTree;
  lang: Lang;
  progress: Record<string, FlowNodeStatus>;
  collapsedSections: Record<string, boolean>;
  selectedNodeId?: string | null;
  projectsCount?: number;
  projectsHref?: string;
}

export function buildRoadmapFlow({
  slug = '',
  tree,
  lang,
  progress,
  collapsedSections,
  selectedNodeId = null,
  projectsCount = 0,
  projectsHref,
}: BuildRoadmapFlowParams): BuiltRoadmapFlow {
  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];
  const sectionIndex: SectionJumpItem[] = [];

  let cursorY = 36;
  let prevMilestoneId: string | null = null;
  let noteSideToggle = 0;

  for (let sIdx = 0; sIdx < tree.sections.length; sIdx++) {
    const sec = tree.sections[sIdx];
    const milestoneId = `milestone-${sec.id}`;
    const secTitle = sec.title[lang] || sec.title.it || sec.title.en;
    const isCollapsed = Boolean(collapsedSections[sec.id]);
    const done = sec.topics.reduce(
      (acc, top) => acc + (progress[top.id] === 'done' ? 1 : 0),
      0,
    );
    const total = sec.topics.length;
    const secY = cursorY;

    nodes.push({
      id: milestoneId,
      type: 'milestone',
      position: {
        x: FLOW_CONSTANTS.CENTER_X - FLOW_CONSTANTS.MILESTONE_W / 2,
        y: secY,
      },
      data: {
        sectionId: sec.id,
        index: sIdx,
        title: secTitle,
        done,
        total,
        collapsed: isCollapsed,
      },
      draggable: false,
    });

    sectionIndex.push({
      id: sec.id,
      index: sIdx,
      title: secTitle,
      y: secY,
      done,
      total,
      collapsed: isCollapsed,
    });

    // Single continuous vertical spine Milestone -> Milestone
    if (prevMilestoneId) {
      edges.push({
        id: `spine-${prevMilestoneId}-${milestoneId}`,
        source: prevMilestoneId,
        target: milestoneId,
        sourceHandle: 'spine-out',
        targetHandle: 'spine-in',
        type: 'straight',
        style: { stroke: '#8B5CF6', strokeWidth: 3, opacity: 0.85 },
      });
    }
    prevMilestoneId = milestoneId;

    // Optional lateral "Nota di Simon" card next to milestone
    const personalNote = slug
      ? getSectionPersonalNote(slug, sIdx, sec.personalNote)
      : sec.personalNote;
    if (personalNote && !isCollapsed) {
      const noteSide: 'left' | 'right' = noteSideToggle % 2 === 0 ? 'left' : 'right';
      noteSideToggle++;
      const noteId = `note-${sec.id}`;
      const noteX =
        noteSide === 'left'
          ? FLOW_CONSTANTS.CENTER_X -
            FLOW_CONSTANTS.MILESTONE_W / 2 -
            44 -
            FLOW_CONSTANTS.SIMON_NOTE_W
          : FLOW_CONSTANTS.CENTER_X + FLOW_CONSTANTS.MILESTONE_W / 2 + 44;
      const noteY = secY - 12;

      nodes.push({
        id: noteId,
        type: 'simonNote',
        position: { x: noteX, y: noteY },
        data: {
          sectionId: sec.id,
          note: personalNote[lang] || personalNote.it || personalNote.en,
          projectsCount: sIdx === 0 ? projectsCount : 0,
          projectsHref: sIdx === 0 ? projectsHref : undefined,
        },
        draggable: false,
      });

      edges.push({
        id: `note-edge-${sec.id}`,
        source: milestoneId,
        target: noteId,
        sourceHandle: noteSide === 'left' ? 'branch-left' : 'branch-right',
        targetHandle: noteSide === 'left' ? 'in-right' : 'in-left',
        type: 'default',
        style: {
          stroke: '#A78BFA',
          strokeWidth: 1.5,
          strokeDasharray: '3 5',
          opacity: 0.55,
        },
      });
    }

    if (isCollapsed || sec.topics.length === 0) {
      cursorY += FLOW_CONSTANTS.MILESTONE_H + (isCollapsed ? 44 : 52);
      continue;
    }

    const hasAnyChildren = sec.topics.some(
      (top) => top.children && top.children.length > 0,
    );
    const bodyStartY =
      secY +
      FLOW_CONSTANTS.MILESTONE_H +
      FLOW_CONSTANTS.SECTION_HEADER_GAP +
      (personalNote ? 64 : 0);

    // PATTERN 1: Inline horizontal row beneath milestone (2-3 simple topics, no children)
    if (sec.topics.length >= 2 && sec.topics.length <= 3 && !hasAnyChildren) {
      const count = sec.topics.length;
      const totalRowW =
        count * FLOW_CONSTANTS.INLINE_TOPIC_W +
        (count - 1) * FLOW_CONSTANTS.INLINE_GAP_X;
      const startX = FLOW_CONSTANTS.CENTER_X - totalRowW / 2;
      let maxH = FLOW_CONSTANTS.TOPIC_H;

      sec.topics.forEach((topic, tIdx) => {
        const title = topic.title[lang] || topic.title.it || topic.title.en;
        const h = estimatePillHeight(title, FLOW_CONSTANTS.INLINE_TOPIC_W);
        maxH = Math.max(maxH, h);
        const priority = resolvePriority(topic, false, tIdx);
        const status = progress[topic.id];
        const topicNodeId = `topic-${topic.id}`;

        nodes.push({
          id: topicNodeId,
          type: 'topic',
          position: {
            x: startX + tIdx * (FLOW_CONSTANTS.INLINE_TOPIC_W + FLOW_CONSTANTS.INLINE_GAP_X),
            y: bodyStartY,
          },
          data: {
            topic,
            sectionTitle: secTitle,
            title,
            status,
            priority,
            optional: Boolean(topic.optional),
            childCount: 0,
            width: FLOW_CONSTANTS.INLINE_TOPIC_W,
            selected: selectedNodeId === topic.id,
          },
          draggable: false,
        });

        const branchEdge = getBranchEdgeStyle(status, priority);
        edges.push({
          id: `edge-${milestoneId}-${topicNodeId}`,
          source: milestoneId,
          target: topicNodeId,
          sourceHandle: 'spine-out',
          targetHandle: 'in-top',
          type: 'default',
          animated: branchEdge.animated,
          style: branchEdge.style,
        });
      });

      cursorY = bodyStartY + maxH + FLOW_CONSTANTS.SECTION_BOTTOM_GAP;
      continue;
    }

    // PATTERN 2: Single topic centered under milestone
    if (sec.topics.length === 1 && !hasAnyChildren) {
      const topic = sec.topics[0];
      const title = topic.title[lang] || topic.title.it || topic.title.en;
      const h = estimatePillHeight(title, FLOW_CONSTANTS.FAN_TOPIC_W);
      const priority = resolvePriority(topic, false, 0);
      const status = progress[topic.id];
      const topicNodeId = `topic-${topic.id}`;

      nodes.push({
        id: topicNodeId,
        type: 'topic',
        position: {
          x: FLOW_CONSTANTS.CENTER_X - FLOW_CONSTANTS.FAN_TOPIC_W / 2,
          y: bodyStartY,
        },
        data: {
          topic,
          sectionTitle: secTitle,
          title,
          status,
          priority,
          optional: Boolean(topic.optional),
          childCount: 0,
          width: FLOW_CONSTANTS.FAN_TOPIC_W,
          selected: selectedNodeId === topic.id,
        },
        draggable: false,
      });

      const branchEdge = getBranchEdgeStyle(status, priority);
      edges.push({
        id: `edge-${milestoneId}-${topicNodeId}`,
        source: milestoneId,
        target: topicNodeId,
        sourceHandle: 'spine-out',
        targetHandle: 'in-top',
        type: 'default',
        animated: branchEdge.animated,
        style: branchEdge.style,
      });

      cursorY = bodyStartY + h + FLOW_CONSTANTS.SECTION_BOTTOM_GAP;
      continue;
    }

    // PATTERN 3: Compact 2xN Option Grids on Left & Right (8+ topics without children)
    if (sec.topics.length >= 8 && !hasAnyChildren) {
      const leftTopics: Array<{ topic: RoadmapTopic; origIdx: number }> = [];
      const rightTopics: Array<{ topic: RoadmapTopic; origIdx: number }> = [];

      sec.topics.forEach((topic, idx) => {
        if (idx % 2 === 0) leftTopics.push({ topic, origIdx: idx });
        else rightTopics.push({ topic, origIdx: idx });
      });

      const layoutSideGrid = (
        items: Array<{ topic: RoadmapTopic; origIdx: number }>,
        side: 'left' | 'right',
      ): number => {
        const colOuterX =
          side === 'left'
            ? FLOW_CONSTANTS.CENTER_X -
              FLOW_CONSTANTS.MILESTONE_W / 2 -
              42 -
              FLOW_CONSTANTS.GRID_TOPIC_W * 2 -
              FLOW_CONSTANTS.GRID_GAP_X
            : FLOW_CONSTANTS.CENTER_X +
              FLOW_CONSTANTS.MILESTONE_W / 2 +
              42 +
              FLOW_CONSTANTS.GRID_TOPIC_W +
              FLOW_CONSTANTS.GRID_GAP_X;

        const colInnerX =
          side === 'left'
            ? FLOW_CONSTANTS.CENTER_X -
              FLOW_CONSTANTS.MILESTONE_W / 2 -
              42 -
              FLOW_CONSTANTS.GRID_TOPIC_W
            : FLOW_CONSTANTS.CENTER_X + FLOW_CONSTANTS.MILESTONE_W / 2 + 42;

        let y = bodyStartY;
        for (let i = 0; i < items.length; i += 2) {
          const row = items.slice(i, i + 2);
          let rowH = FLOW_CONSTANTS.TOPIC_H;
          row.forEach((entry) => {
            const title =
              entry.topic.title[lang] ||
              entry.topic.title.it ||
              entry.topic.title.en;
            rowH = Math.max(
              rowH,
              estimatePillHeight(title, FLOW_CONSTANTS.GRID_TOPIC_W),
            );
          });

          row.forEach((entry, colIdx) => {
            const { topic, origIdx } = entry;
            const title =
              topic.title[lang] || topic.title.it || topic.title.en;
            const priority = resolvePriority(topic, true, origIdx);
            const status = progress[topic.id];
            const topicNodeId = `topic-${topic.id}`;
            // Place first item of pair in inner column closest to spine
            const x = colIdx === 0 ? colInnerX : colOuterX;

            nodes.push({
              id: topicNodeId,
              type: 'topic',
              position: { x, y },
              data: {
                topic,
                sectionTitle: secTitle,
                title,
                status,
                priority,
                optional: Boolean(topic.optional),
                childCount: 0,
                width: FLOW_CONSTANTS.GRID_TOPIC_W,
                selected: selectedNodeId === topic.id,
              },
              draggable: false,
            });

            const branchEdge = getBranchEdgeStyle(status, priority);
            edges.push({
              id: `edge-${milestoneId}-${topicNodeId}`,
              source: milestoneId,
              target: topicNodeId,
              sourceHandle: side === 'left' ? 'branch-left' : 'branch-right',
              targetHandle: side === 'left' ? 'in-right' : 'in-left',
              type: 'default',
              animated: branchEdge.animated,
              style: branchEdge.style,
            });
          });

          y += rowH + FLOW_CONSTANTS.TOPIC_GAP_Y;
        }
        return y;
      };

      const leftEnd = layoutSideGrid(leftTopics, 'left');
      const rightEnd = layoutSideGrid(rightTopics, 'right');
      cursorY = Math.max(leftEnd, rightEnd) + FLOW_CONSTANTS.SECTION_BOTTOM_GAP;
      continue;
    }

    // PATTERN 4: Compact Left/Right Fan-out Stacks (4-7 topics or topics with children)
    let leftY = bodyStartY;
    let rightY = bodyStartY;
    const leftX =
      FLOW_CONSTANTS.CENTER_X -
      FLOW_CONSTANTS.MILESTONE_W / 2 -
      42 -
      FLOW_CONSTANTS.FAN_TOPIC_W;
    const rightX =
      FLOW_CONSTANTS.CENTER_X + FLOW_CONSTANTS.MILESTONE_W / 2 + 42;
    const leftSubX = leftX - 28 - FLOW_CONSTANTS.SUBTOPIC_W;
    const rightSubX = rightX + FLOW_CONSTANTS.FAN_TOPIC_W + 28;

    sec.topics.forEach((topic, tIdx) => {
      const side: 'left' | 'right' = tIdx % 2 === 0 ? 'left' : 'right';
      const title = topic.title[lang] || topic.title.it || topic.title.en;
      const children = topic.children ?? [];
      const topicH = estimatePillHeight(title, FLOW_CONSTANTS.FAN_TOPIC_W);
      const childrenBlockH =
        children.length > 0
          ? children.length * FLOW_CONSTANTS.SUBTOPIC_H +
            (children.length - 1) * FLOW_CONSTANTS.SUBTOPIC_GAP_Y
          : 0;
      const rowH = Math.max(topicH, childrenBlockH);

      const baseY = side === 'left' ? leftY : rightY;
      const topicY = baseY + (rowH - topicH) / 2;
      const topicX = side === 'left' ? leftX : rightX;
      const priority = resolvePriority(topic, false, tIdx);
      const status = progress[topic.id];
      const topicNodeId = `topic-${topic.id}`;

      nodes.push({
        id: topicNodeId,
        type: 'topic',
        position: { x: topicX, y: topicY },
        data: {
          topic,
          sectionTitle: secTitle,
          title,
          status,
          priority,
          optional: Boolean(topic.optional),
          childCount: children.length,
          width: FLOW_CONSTANTS.FAN_TOPIC_W,
          selected: selectedNodeId === topic.id,
        },
        draggable: false,
      });

      const branchEdge = getBranchEdgeStyle(status, priority);
      edges.push({
        id: `edge-${milestoneId}-${topicNodeId}`,
        source: milestoneId,
        target: topicNodeId,
        sourceHandle: side === 'left' ? 'branch-left' : 'branch-right',
        targetHandle: side === 'left' ? 'in-right' : 'in-left',
        type: 'default',
        animated: branchEdge.animated,
        style: branchEdge.style,
      });

      if (children.length > 0) {
        const subX = side === 'left' ? leftSubX : rightSubX;
        let subCursorY = baseY + (rowH - childrenBlockH) / 2;

        children.forEach((child) => {
          const childTitle =
            child.title[lang] || child.title.it || child.title.en;
          const childStatus = progress[child.id];
          const childNodeId = `sub-${child.id}`;

          nodes.push({
            id: childNodeId,
            type: 'subtopic',
            position: { x: subX, y: subCursorY },
            data: {
              child,
              parentTopic: topic,
              sectionTitle: secTitle,
              title: childTitle,
              status: childStatus,
              optional: Boolean(child.optional),
              selected: selectedNodeId === child.id,
            },
            draggable: false,
          });

          edges.push({
            id: `subedge-${topicNodeId}-${childNodeId}`,
            source: topicNodeId,
            target: childNodeId,
            sourceHandle: side === 'left' ? 'sub-left' : 'sub-right',
            targetHandle: side === 'left' ? 'in-right' : 'in-left',
            type: 'default',
            animated: childStatus === 'learning',
            style: getSubtopicEdgeStyle(childStatus),
          });

          subCursorY +=
            FLOW_CONSTANTS.SUBTOPIC_H + FLOW_CONSTANTS.SUBTOPIC_GAP_Y;
        });
      }

      if (side === 'left') {
        leftY += rowH + FLOW_CONSTANTS.TOPIC_GAP_Y;
      } else {
        rightY += rowH + FLOW_CONSTANTS.TOPIC_GAP_Y;
      }
    });

    cursorY = Math.max(leftY, rightY) + FLOW_CONSTANTS.SECTION_BOTTOM_GAP;
  }

  return { nodes, edges, sectionIndex };
}
