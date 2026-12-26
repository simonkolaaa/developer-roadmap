import type {
  RoadmapChildTopic,
  RoadmapTopic,
  RoadmapTree,
} from './roadmap-schema';
import type { Lang } from '../i18n/ui';

export type FlowNodeStatus = 'done' | 'learning' | 'skip' | undefined;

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
  optional: boolean;
  childCount: number;
  side: 'left' | 'right';
  selected: boolean;
}

export interface SubtopicNodeData extends Record<string, unknown> {
  child: RoadmapChildTopic;
  parentTopic: RoadmapTopic;
  sectionTitle: string;
  title: string;
  status: FlowNodeStatus;
  optional: boolean;
  side: 'left' | 'right';
  selected: boolean;
}

export interface FlowNode {
  id: string;
  type: 'milestone' | 'topic' | 'subtopic';
  position: { x: number; y: number };
  data: MilestoneNodeData | TopicNodeData | SubtopicNodeData;
  draggable?: boolean;
  selectable?: boolean;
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
  MILESTONE_W: 340,
  MILESTONE_H: 62,
  TOPIC_W: 280,
  SUBTOPIC_W: 210,
  SUBTOPIC_H: 48,
  SUBTOPIC_GAP: 10,
  LEFT_TOPIC_X: -460,
  RIGHT_TOPIC_X: 180,
  LEFT_SUB_X: -730,
  RIGHT_SUB_X: 520,
  SECTION_HEADER_GAP: 30,
  TOPIC_ROW_GAP: 26,
  SECTION_BOTTOM_GAP: 60,
  RIGHT_STAGGER_Y: 24,
} as const;

export function estimateTopicHeight(title: string, optional?: boolean): number {
  const lines = Math.max(1, Math.ceil(title.length / 26));
  return Math.max(66, 38 + lines * 20 + (optional ? 22 : 0));
}

function getBranchEdgeStyle(
  status: FlowNodeStatus,
  optional?: boolean,
): { style: FlowEdge['style']; animated: boolean } {
  if (status === 'done') {
    return {
      style: { stroke: '#10B981', strokeWidth: 2.5, opacity: 0.95 },
      animated: false,
    };
  }
  if (status === 'learning') {
    return {
      style: { stroke: '#22D3EE', strokeWidth: 2.5, opacity: 0.95 },
      animated: true,
    };
  }
  if (status === 'skip') {
    return {
      style: {
        stroke: '#52525B',
        strokeWidth: 1.5,
        strokeDasharray: '4 4',
        opacity: 0.7,
      },
      animated: false,
    };
  }
  if (optional) {
    return {
      style: {
        stroke: '#64748B',
        strokeWidth: 1.6,
        strokeDasharray: '5 5',
        opacity: 0.75,
      },
      animated: false,
    };
  }
  return {
    style: { stroke: '#8B5CF6', strokeWidth: 2, opacity: 0.72 },
    animated: false,
  };
}

function getSubtopicEdgeStyle(status: FlowNodeStatus): FlowEdge['style'] {
  if (status === 'done') {
    return {
      stroke: '#10B981',
      strokeWidth: 2,
      strokeDasharray: '5 5',
      opacity: 0.9,
    };
  }
  if (status === 'learning') {
    return {
      stroke: '#22D3EE',
      strokeWidth: 2,
      strokeDasharray: '5 5',
      opacity: 0.9,
    };
  }
  if (status === 'skip') {
    return {
      stroke: '#52525B',
      strokeWidth: 1.5,
      strokeDasharray: '4 4',
      opacity: 0.6,
    };
  }
  return {
    stroke: '#475569',
    strokeWidth: 1.6,
    strokeDasharray: '5 5',
    opacity: 0.75,
  };
}

export interface BuildRoadmapFlowParams {
  tree: RoadmapTree;
  lang: Lang;
  progress: Record<string, FlowNodeStatus>;
  collapsedSections: Record<string, boolean>;
  selectedNodeId?: string | null;
}

export function buildRoadmapFlow({
  tree,
  lang,
  progress,
  collapsedSections,
  selectedNodeId = null,
}: BuildRoadmapFlowParams): BuiltRoadmapFlow {
  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];
  const sectionIndex: SectionJumpItem[] = [];

  let cursorY = 40;
  let prevMilestoneId: string | null = null;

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

    if (prevMilestoneId) {
      edges.push({
        id: `spine-${prevMilestoneId}-${milestoneId}`,
        source: prevMilestoneId,
        target: milestoneId,
        sourceHandle: 'spine-out',
        targetHandle: 'spine-in',
        type: 'smoothstep',
        style: { stroke: '#8B5CF6', strokeWidth: 2.5, opacity: 0.78 },
      });
    }
    prevMilestoneId = milestoneId;

    cursorY += FLOW_CONSTANTS.MILESTONE_H + FLOW_CONSTANTS.SECTION_HEADER_GAP;

    if (isCollapsed || sec.topics.length === 0) {
      cursorY += isCollapsed ? 28 : FLOW_CONSTANTS.SECTION_BOTTOM_GAP;
      continue;
    }

    let leftY = cursorY;
    let rightY = cursorY + FLOW_CONSTANTS.RIGHT_STAGGER_Y;

    for (let tIdx = 0; tIdx < sec.topics.length; tIdx++) {
      const topic = sec.topics[tIdx];
      const side: 'left' | 'right' = tIdx % 2 === 0 ? 'left' : 'right';
      const title = topic.title[lang] || topic.title.it || topic.title.en;
      const children = topic.children ?? [];
      const topicH = estimateTopicHeight(title, topic.optional);
      const childrenBlockH =
        children.length > 0
          ? children.length * FLOW_CONSTANTS.SUBTOPIC_H +
            (children.length - 1) * FLOW_CONSTANTS.SUBTOPIC_GAP
          : 0;
      const rowH = Math.max(topicH, childrenBlockH);

      const baseY = side === 'left' ? leftY : rightY;
      const topicY = baseY + (rowH - topicH) / 2;
      const topicX =
        side === 'left'
          ? FLOW_CONSTANTS.LEFT_TOPIC_X
          : FLOW_CONSTANTS.RIGHT_TOPIC_X;
      const topicNodeId = `topic-${topic.id}`;
      const status = progress[topic.id];

      nodes.push({
        id: topicNodeId,
        type: 'topic',
        position: { x: topicX, y: topicY },
        data: {
          topic,
          sectionTitle: secTitle,
          title,
          status,
          optional: Boolean(topic.optional),
          childCount: children.length,
          side,
          selected: selectedNodeId === topic.id,
        },
        draggable: false,
      });

      const branchEdge = getBranchEdgeStyle(status, topic.optional);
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
        const subX =
          side === 'left'
            ? FLOW_CONSTANTS.LEFT_SUB_X
            : FLOW_CONSTANTS.RIGHT_SUB_X;
        let subCursorY = baseY + (rowH - childrenBlockH) / 2;

        for (const child of children) {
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
              side,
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
            FLOW_CONSTANTS.SUBTOPIC_H + FLOW_CONSTANTS.SUBTOPIC_GAP;
        }
      }

      if (side === 'left') {
        leftY += rowH + FLOW_CONSTANTS.TOPIC_ROW_GAP;
      } else {
        rightY += rowH + FLOW_CONSTANTS.TOPIC_ROW_GAP;
      }
    }

    cursorY = Math.max(leftY, rightY) + FLOW_CONSTANTS.SECTION_BOTTOM_GAP;
  }

  return { nodes, edges, sectionIndex };
}
