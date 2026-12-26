import matter from 'gray-matter';
import catalogIndexData from '../data/catalog-index.json';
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

interface CatalogIndexFile {
  roadmaps: RoadmapSummary[];
  bestPractices: RoadmapSummary[];
}

const catalogIndex = catalogIndexData as CatalogIndexFile;

// Lazy (non-eager) globs: load ONLY the single requested slug on demand
const roadmapMdLoaders = import.meta.glob<string>('/src/data/roadmaps/*/*.md', {
  query: '?raw',
  import: 'default',
});

const roadmapJsonLoaders = import.meta.glob<{ default: unknown }>(
  '/src/data/roadmaps/*/*.json',
);

const bpMdLoaders = import.meta.glob<string>(
  '/src/data/best-practices/*/*.md',
  {
    query: '?raw',
    import: 'default',
  },
);

const bpJsonLoaders = import.meta.glob<{ default: unknown }>(
  '/src/data/best-practices/*/*.json',
);

const g = globalThis as typeof globalThis & {
  __devRoadmapsDetailCache?: {
    roadmapDetails: Map<string, RoadmapDetail | null>;
    bpDetails: Map<string, RoadmapDetail | null>;
  };
};

const cache = (g.__devRoadmapsDetailCache ??= {
  roadmapDetails: new Map<string, RoadmapDetail | null>(),
  bpDetails: new Map<string, RoadmapDetail | null>(),
});

async function loadRoadmapDetail(
  slug: string,
  mdLoaders: Record<string, () => Promise<string>>,
  jsonLoaders: Record<string, () => Promise<{ default: unknown }>>,
  prefix: string,
): Promise<RoadmapDetail | null> {
  const loadMd = mdLoaders[`${prefix}${slug}/${slug}.md`];
  const loadTree = jsonLoaders[`${prefix}${slug}/${slug}.json`];
  const loadContent = jsonLoaders[`${prefix}${slug}/content.json`];

  if (!loadMd || !loadTree || !loadContent) {
    return null;
  }

  try {
    const [rawMd, treeMod, contentMod] = await Promise.all([
      loadMd(),
      loadTree(),
      loadContent(),
    ]);
    const parsedMd = matter(rawMd);
    const fmResult = RoadmapFrontmatterV2Schema.safeParse(parsedMd.data);
    if (!fmResult.success) return null;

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

export function listRoadmaps(): RoadmapSummary[] {
  return catalogIndex.roadmaps;
}

export function getRoadmapsIndex(): RoadmapSummary[] {
  return catalogIndex.roadmaps;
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
    roadmapMdLoaders,
    roadmapJsonLoaders,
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
  return catalogIndex.bestPractices;
}

export async function getBestPractice(
  slug: string,
): Promise<RoadmapDetail | null> {
  if (cache.bpDetails.has(slug)) {
    return cache.bpDetails.get(slug) ?? null;
  }

  const detail = await loadRoadmapDetail(
    slug,
    bpMdLoaders,
    bpJsonLoaders,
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
