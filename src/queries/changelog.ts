export interface ChangelogImage {
  title: string;
  url: string;
}

export interface ChangelogDocument {
  _id: string;
  slug: string;
  title: string;
  description: string;
  images?: ChangelogImage[];
  createdAt: string;
  updatedAt: string;
}

type ListChangelogQuery = {
  limit?: number;
};

const LOCAL_CHANGELOGS: ChangelogDocument[] = [
  {
    _id: 'cl-2026-nexus',
    slug: 'chrono-nexus-awwwards-edition',
    title: 'CHRONO // NEXUS — Awwwards Creative Direction & Full Interactive Graph Engine',
    description:
      'Complete architectural overhaul featuring custom WebGL GLSL shaders, kinetic typography, interactive blueprint node renderer for 90+ roadmaps, and AI study path synthesis.',
    createdAt: '2026-11-05T10:00:00.000Z',
    updatedAt: '2026-11-05T10:00:00.000Z',
  },
  {
    _id: 'cl-2026-ai',
    slug: 'ai-roadmap-generator-v2',
    title: 'Interactive AI Roadmap Generator & Local Progress Engine',
    description:
      'Added real-time Mermaid flowchart synthesis with clickable concept definitions, local progress persistence, and instant custom roadmap saving.',
    createdAt: '2026-09-18T10:00:00.000Z',
    updatedAt: '2026-09-18T10:00:00.000Z',
  },
  {
    _id: 'cl-2026-it-notes',
    slug: 'university-and-cs-tracks',
    title: '12 Curated Italian Computer Science & Engineering Tracks',
    description:
      'Published structured interactive tracks for Fondamenti di Programmazione, OOP, Java, Python, Rust, Go, System Architecture, Cybersecurity, and Maturità.',
    createdAt: '2026-06-02T10:00:00.000Z',
    updatedAt: '2026-06-02T10:00:00.000Z',
  },
];

export async function listChangelog(
  query: ListChangelogQuery = {},
): Promise<ChangelogDocument[]> {
  const limit = query.limit ?? LOCAL_CHANGELOGS.length;
  return LOCAL_CHANGELOGS.slice(0, limit);
}
