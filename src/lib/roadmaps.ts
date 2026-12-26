import matter from 'gray-matter';
import {
  RoadmapContentMapSchema,
  RoadmapFrontmatterV2Schema,
  RoadmapTreeSchema,
  type RoadmapContentMap,
  type RoadmapFrontmatterV2,
  type RoadmapTopic,
  type RoadmapTree,
  type TopicContentEntry,
} from './roadmap-schema';

export interface RoadmapSummary {
  slug: string;
  frontmatter: RoadmapFrontmatterV2;
  topicCount: number;
}

export interface RoadmapDetail {
  slug: string;
  frontmatter: RoadmapFrontmatterV2;
  tree: RoadmapTree;
  content: RoadmapContentMap;
}

export interface RoadmapTopicDetail {
  roadmap: RoadmapDetail;
  topic: RoadmapTopic;
  sectionTitle: { it: string; en: string };
  entry: TopicContentEntry | null;
}

type TreeCountShape = {
  sections?: Array<{
    topics?: Array<{ id?: string; children?: unknown[] }>;
  }>;
};

const roadmapMdModules = import.meta.glob<string>(
  '/src/data/roadmaps/*/*.md',
  {
    eager: true,
    query: '?raw',
    import: 'default',
  },
);

const roadmapTreeMetaModules = import.meta.glob<TreeCountShape>(
  ['/src/data/roadmaps/*/*.json', '!/src/data/roadmaps/*/content.json'],
  {
    eager: true,
    import: 'default',
  },
);

const roadmapTreeModules = import.meta.glob<{ default: unknown }>(
  '/src/data/roadmaps/*/*.json',
);

const bpMdModules = import.meta.glob<string>(
  '/src/data/best-practices/*/*.md',
  {
    eager: true,
    query: '?raw',
    import: 'default',
  },
);

const bpTreeMetaModules = import.meta.glob<TreeCountShape>(
  [
    '/src/data/best-practices/*/*.json',
    '!/src/data/best-practices/*/content.json',
  ],
  {
    eager: true,
    import: 'default',
  },
);

const bpTreeModules = import.meta.glob<{ default: unknown }>(
  '/src/data/best-practices/*/*.json',
);

function countTopics(tree?: TreeCountShape): number {
  if (!tree?.sections || !Array.isArray(tree.sections)) return 0;
  let total = 0;
  for (const sec of tree.sections) {
    if (Array.isArray(sec.topics)) {
      total += sec.topics.length;
    }
  }
  return total;
}

function parseRoadmapSummaries(
  mdModules: Record<string, string>,
  treeMetaModules: Record<string, TreeCountShape>,
  prefix: string,
): RoadmapSummary[] {
  const results: RoadmapSummary[] = [];

  for (const [filePath, raw] of Object.entries(mdModules)) {
    const rel = filePath.replace(prefix, '');
    const parts = rel.split('/');
    if (parts.length !== 2) continue;
    const [slug, filename] = parts;
    if (filename !== `${slug}.md`) continue;

    try {
      const parsed = matter(raw);
      const valid = RoadmapFrontmatterV2Schema.safeParse(parsed.data);
      if (valid.success) {
        const treeKey = `${prefix}${slug}/${slug}.json`;
        results.push({
          slug,
          frontmatter: valid.data,
          topicCount: countTopics(treeMetaModules[treeKey]),
        });
      }
    } catch {
      // Ignore invalid markdown entries
    }
  }

  return results.sort(
    (a, b) =>
      a.frontmatter.order - b.frontmatter.order ||
      a.slug.localeCompare(b.slug),
  );
}

async function loadRoadmapDetail(
  slug: string,
  mdModules: Record<string, string>,
  jsonModules: Record<string, () => Promise<{ default: unknown }>>,
  prefix: string,
): Promise<RoadmapDetail | null> {
  const mdKey = `${prefix}${slug}/${slug}.md`;
  const treeKey = `${prefix}${slug}/${slug}.json`;
  const contentKey = `${prefix}${slug}/content.json`;

  const rawMd = mdModules[mdKey];
  const loadTree = jsonModules[treeKey];
  const loadContent = jsonModules[contentKey];

  if (!rawMd || !loadTree || !loadContent) {
    return null;
  }

  try {
    const parsedMd = matter(rawMd);
    const fmResult = RoadmapFrontmatterV2Schema.safeParse(parsedMd.data);
    if (!fmResult.success) return null;

    const [treeMod, contentMod] = await Promise.all([loadTree(), loadContent()]);
    const treeResult = RoadmapTreeSchema.safeParse(treeMod.default ?? treeMod);
    const contentResult = RoadmapContentMapSchema.safeParse(
      contentMod.default ?? contentMod,
    );

    if (!treeResult.success || !contentResult.success) return null;

    return {
      slug,
      frontmatter: fmResult.data,
      tree: treeResult.data,
      content: contentResult.data,
    };
  } catch {
    return null;
  }
}

const g = globalThis as typeof globalThis & {
  __devRoadmapsCache?: {
    roadmaps: RoadmapSummary[] | null;
    bestPractices: RoadmapSummary[] | null;
    roadmapDetails: Map<string, RoadmapDetail | null>;
    bpDetails: Map<string, RoadmapDetail | null>;
  };
};

const cache = (g.__devRoadmapsCache ??= {
  roadmaps: null,
  bestPractices: null,
  roadmapDetails: new Map<string, RoadmapDetail | null>(),
  bpDetails: new Map<string, RoadmapDetail | null>(),
});

export function listRoadmaps(): RoadmapSummary[] {
  return (cache.roadmaps ??= parseRoadmapSummaries(
    roadmapMdModules,
    roadmapTreeMetaModules,
    '/src/data/roadmaps/',
  ));
}

export function getRoadmapsIndex(): RoadmapSummary[] {
  return listRoadmaps();
}

export async function getRoadmap(slug: string): Promise<RoadmapDetail | null> {
  const normalized =
    slug === 'golang'
      ? 'go'
      : slug === 'cyber-security'
        ? 'cybersecurity'
        : slug;

  if (cache.roadmapDetails.has(normalized)) {
    return cache.roadmapDetails.get(normalized) ?? null;
  }

  const detail = await loadRoadmapDetail(
    normalized,
    roadmapMdModules,
    roadmapTreeModules,
    '/src/data/roadmaps/',
  );
  cache.roadmapDetails.set(normalized, detail);
  return detail;
}

export async function getRoadmapDetail(
  slug: string,
): Promise<RoadmapDetail | null> {
  return getRoadmap(slug);
}

export async function getTopic(
  slug: string,
  topicId: string,
): Promise<RoadmapTopicDetail | null> {
  const roadmap = await getRoadmap(slug);
  if (!roadmap) return null;

  for (const section of roadmap.tree.sections) {
    for (const topic of section.topics) {
      if (topic.id === topicId) {
        return {
          roadmap,
          topic,
          sectionTitle: section.title,
          entry: roadmap.content[topic.id] ?? null,
        };
      }
      for (const child of topic.children ?? []) {
        if (child.id === topicId) {
          return {
            roadmap,
            topic: { ...child, children: [] },
            sectionTitle: section.title,
            entry:
              roadmap.content[child.id] ?? roadmap.content[topic.id] ?? null,
          };
        }
      }
    }
  }

  return null;
}

export function listBestPractices(): RoadmapSummary[] {
  return (cache.bestPractices ??= parseRoadmapSummaries(
    bpMdModules,
    bpTreeMetaModules,
    '/src/data/best-practices/',
  ));
}

export async function getBestPractice(
  slug: string,
): Promise<RoadmapDetail | null> {
  if (cache.bpDetails.has(slug)) {
    return cache.bpDetails.get(slug) ?? null;
  }

  const detail = await loadRoadmapDetail(
    slug,
    bpMdModules,
    bpTreeModules,
    '/src/data/best-practices/',
  );
  cache.bpDetails.set(slug, detail);
  return detail;
}

export async function getBestPracticeTopic(
  slug: string,
  topicId: string,
): Promise<RoadmapTopicDetail | null> {
  const bp = await getBestPractice(slug);
  if (!bp) return null;

  for (const section of bp.tree.sections) {
    for (const topic of section.topics) {
      if (topic.id === topicId) {
        return {
          roadmap: bp,
          topic,
          sectionTitle: section.title,
          entry: bp.content[topic.id] ?? null,
        };
      }
    }
  }
  return null;
}
