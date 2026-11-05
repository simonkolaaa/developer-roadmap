import { queryOptions } from '@tanstack/react-query';
import { httpGet } from '../lib/query-http';
import { DateTime } from 'luxon';
import { LOCAL_ROADMAPS } from '../data/local-roadmaps';
import type { MarkdownFileType } from '../lib/file';
import type { RoadmapFrontmatter } from '../lib/roadmap';

export const allowedOfficialRoadmapType = [
  'skill',
  'role',
  'best-practice',
] as const;
export type AllowedOfficialRoadmapType =
  (typeof allowedOfficialRoadmapType)[number];

export const allowedOfficialRoadmapQuestionType = ['faq', 'main'] as const;
export type AllowedOfficialRoadmapQuestionType =
  (typeof allowedOfficialRoadmapQuestionType)[number];

export type OfficialRoadmapQuestion = {
  _id: string;
  type: AllowedOfficialRoadmapQuestionType;
  title: string;
  description: any;
};

export type OfficialRoadmapCourse = {
  _id: string;
  title: string;
  description: string;
  link: string;
  instructor: {
    name: string;
    image: string;
    title: string;
  };
  features: string[];
};

export interface OfficialRoadmapDocument {
  _id?: string;
  order: number;

  title: {
    card: string;
    page: string;
  };
  description: string;

  slug: string;
  nodes: any[];
  edges: any[];

  draft: {
    nodes: any[];
    edges: any[];
  };

  seo: {
    title: string;
    description: string;
    keywords: string[];
  };
  openGraph?: {
    image?: string;
  };
  partner?: {
    description: string;
    linkText: string;
    link: string;
  };
  type: AllowedOfficialRoadmapType;
  dimensions?: {
    height: number;
    width: number;
  };

  questions?: OfficialRoadmapQuestion[];
  relatedRoadmaps?: string[];
  courses?: string[];

  createdAt: Date;
  updatedAt: Date;
  isLocal?: boolean;
  topics?: any[];
}

export type OfficialRoadmapWithCourses = Omit<
  OfficialRoadmapDocument,
  'courses'
> & {
  courses: OfficialRoadmapCourse[];
};

// Slug aliases to bridge differences between LOCAL_ROADMAPS and official roadmaps
const SLUG_ALIASES: Record<string, string> = {
  golang: 'go',
  go: 'golang',
  'cyber-security': 'cybersecurity',
  cybersecurity: 'cyber-security',
};

const roadmapMarkdownFiles = import.meta.glob<MarkdownFileType<RoadmapFrontmatter>>(
  '/src/data/roadmaps/*/*.md',
  { eager: true },
);

const roadmapJsonMap = import.meta.glob<any>(
  '/src/data/roadmaps/*/*.json',
  { eager: true, import: 'default' },
);

function parseOfficialMarkdownRoadmaps(): OfficialRoadmapDocument[] {
  const results: OfficialRoadmapDocument[] = [];

  for (const [filePath, mdFile] of Object.entries(roadmapMarkdownFiles)) {
    const parts = filePath.split('/');
    const fileName = parts.pop()?.replace('.md', '') || '';
    const folderName = parts.pop() || '';
    const slug = folderName || fileName;
    const fm = mdFile?.frontmatter;
    if (!fm || fm.isHidden) continue;

    const tags = fm.tags || [];
    const type: AllowedOfficialRoadmapType = tags.includes('role-roadmap')
      ? 'role'
      : tags.includes('best-practice')
        ? 'best-practice'
        : 'skill';

    const questions: OfficialRoadmapQuestion[] = [];
    if (fm.question?.title) {
      questions.push({
        _id: `${slug}-main-q`,
        type: 'main',
        title: fm.question.title,
        description: fm.question.description,
      });
    }

    results.push({
      _id: slug,
      order: fm.order ?? 99,
      title: {
        card: fm.briefTitle || fm.title || slug,
        page: fm.title || fm.briefTitle || slug,
      },
      description: fm.briefDescription || fm.description || '',
      slug,
      nodes: [],
      edges: [],
      draft: { nodes: [], edges: [] },
      seo: {
        title: fm.seo?.title || fm.title || `${slug} Roadmap`,
        description: fm.seo?.description || fm.description || '',
        keywords: fm.seo?.keywords || [slug, 'roadmap', 'developer'],
      },
      partner: fm.partner,
      type,
      dimensions: fm.dimensions || { width: 968, height: 2400 },
      questions,
      relatedRoadmaps: fm.relatedRoadmaps || [],
      courses: [],
      createdAt: fm.schema?.datePublished
        ? new Date(fm.schema.datePublished)
        : new Date('2024-01-01'),
      updatedAt: fm.schema?.dateModified
        ? new Date(fm.schema.dateModified)
        : new Date(),
    });
  }

  return results.sort((a, b) => a.order - b.order);
}

export function officialRoadmapOptions(slug: string) {
  return queryOptions({
    queryKey: ['official-roadmap', slug],
    queryFn: () => {
      return httpGet<OfficialRoadmapWithCourses>(
        `/${slug}.json`,
      );
    },
  });
}

export async function getOfficialRoadmapGraphJson(roadmapSlug: string): Promise<{ nodes: any[]; edges: any[] } | null> {
  const candidates = [
    roadmapSlug,
    SLUG_ALIASES[roadmapSlug],
    roadmapSlug.replace(/-best-practices$/, ''),
  ].filter(Boolean);

  for (const slug of candidates) {
    // Check direct roadmap json or beginner json
    const directKey = `/src/data/roadmaps/${slug}/${slug}.json`;
    if (roadmapJsonMap[directKey]) {
      const mod = roadmapJsonMap[directKey];
      return mod?.default || mod;
    }

    // Check if it's a variant like frontend-beginner inside frontend/
    const parentSlug = slug.replace(/-beginner$/, '');
    const variantKey = `/src/data/roadmaps/${parentSlug}/${slug}.json`;
    if (roadmapJsonMap[variantKey]) {
      const mod = roadmapJsonMap[variantKey];
      return mod?.default || mod;
    }
  }

  return null;
}

export async function officialRoadmapDetails(roadmapSlug: string): Promise<OfficialRoadmapWithCourses | null> {
  const local =
    LOCAL_ROADMAPS.find((r) => r.slug === roadmapSlug) ||
    (SLUG_ALIASES[roadmapSlug]
      ? LOCAL_ROADMAPS.find((r) => r.slug === SLUG_ALIASES[roadmapSlug])
      : undefined);

  const allMdRoadmaps = parseOfficialMarkdownRoadmaps();
  const mdMatch =
    allMdRoadmaps.find((r) => r.slug === roadmapSlug) ||
    (SLUG_ALIASES[roadmapSlug]
      ? allMdRoadmaps.find((r) => r.slug === SLUG_ALIASES[roadmapSlug])
      : undefined);

  const graph = await getOfficialRoadmapGraphJson(roadmapSlug);

  if (local) {
    return {
      ...(mdMatch || {}),
      ...local,
      slug: roadmapSlug,
      nodes: graph?.nodes || [],
      edges: graph?.edges || [],
      draft: { nodes: [], edges: [] },
      seo: mdMatch?.seo || {
        title: `${local.title.page} — Simon Kola Roadmaps`,
        description: local.description,
        keywords: [local.slug, 'roadmap', 'developer', 'simon kola'],
      },
      dimensions: mdMatch?.dimensions || { width: 968, height: 2000 },
      courses: [],
      createdAt: new Date(local.createdAt),
      updatedAt: new Date(local.updatedAt),
      isLocal: true,
    } as unknown as OfficialRoadmapWithCourses;
  }

  if (mdMatch) {
    return {
      ...mdMatch,
      nodes: graph?.nodes || [],
      edges: graph?.edges || [],
      courses: [],
    } as OfficialRoadmapWithCourses;
  }

  if (graph) {
    return {
      _id: roadmapSlug,
      order: 99,
      title: {
        card: roadmapSlug.replace(/-/g, ' ').toUpperCase(),
        page: `${roadmapSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} Roadmap`,
      },
      description: `Interactive learning path and blueprint for ${roadmapSlug.replace(/-/g, ' ')}.`,
      slug: roadmapSlug,
      nodes: graph.nodes || [],
      edges: graph.edges || [],
      draft: { nodes: [], edges: [] },
      seo: {
        title: `${roadmapSlug} Roadmap`,
        description: `Step by step guide for ${roadmapSlug}`,
        keywords: [roadmapSlug, 'roadmap'],
      },
      type: 'skill',
      dimensions: { width: 968, height: 2000 },
      courses: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  return null;
}

export async function listOfficialRoadmaps(): Promise<OfficialRoadmapDocument[]> {
  const mdRoadmaps = parseOfficialMarkdownRoadmaps();
  const localMap = new Map(LOCAL_ROADMAPS.map((r) => [r.slug, r]));
  const combined: OfficialRoadmapDocument[] = [];
  const seen = new Set<string>();

  // First include all LOCAL_ROADMAPS (enriched with SEO)
  for (const local of LOCAL_ROADMAPS) {
    seen.add(local.slug);
    if (SLUG_ALIASES[local.slug]) seen.add(SLUG_ALIASES[local.slug]);
    combined.push({
      ...local,
      nodes: [],
      edges: [],
      draft: { nodes: [], edges: [] },
      seo: {
        title: local.title.page,
        description: local.description,
        keywords: [local.slug, 'roadmap'],
      },
      dimensions: { width: 968, height: 2000 },
      createdAt: new Date(local.createdAt),
      updatedAt: new Date(local.updatedAt),
      isLocal: true,
    } as unknown as OfficialRoadmapDocument);
  }

  // Then include all official markdown roadmaps not already in seen
  for (const md of mdRoadmaps) {
    if (!seen.has(md.slug)) {
      seen.add(md.slug);
      combined.push(md);
    }
  }

  return combined;
}

export async function listOfficialBeginnerRoadmaps(): Promise<OfficialRoadmapDocument[]> {
  return [];
}

export function isNewRoadmap(createdAt: Date | string) {
  if (!createdAt) return false;
  return (
    DateTime.now().diff(DateTime.fromJSDate(new Date(createdAt)), 'days').days <
    45
  );
}
