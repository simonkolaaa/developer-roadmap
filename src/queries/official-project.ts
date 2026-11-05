import { DateTime } from 'luxon';
import type { MarkdownFileType } from '../lib/file';

export const allowedOfficialProjectDifficulty = [
  'beginner',
  'intermediate',
  'advanced',
] as const;
export type AllowedOfficialProjectDifficulty =
  (typeof allowedOfficialProjectDifficulty)[number];

export const allowedOfficialProjectStatus = ['draft', 'published'] as const;
export type AllowedOfficialProjectStatus =
  (typeof allowedOfficialProjectStatus)[number];

export interface OfficialProjectDocument {
  _id: string;
  order: number;
  title: string;
  description: string;
  slug: string;
  difficulty: AllowedOfficialProjectDifficulty;
  topics: string[];
  status: AllowedOfficialProjectStatus;
  publishedAt?: Date;
  content: any;
  seo: {
    title?: string;
    description?: string;
    keywords?: string[];
  };
  skills: string[];
  roadmapIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

const projectFiles = import.meta.glob<MarkdownFileType<any>>(
  '/src/data/projects/*.md',
  { eager: true },
);

function getAllLocalProjects(): OfficialProjectDocument[] {
  return Object.entries(projectFiles)
    .map(([filePath, file]) => {
      const slug = filePath.split('/').pop()?.replace('.md', '') || '';
      const fm = file.frontmatter || {};
      return {
        _id: slug,
        order: fm.sort ?? 99,
        title: fm.title || slug,
        description: fm.description || '',
        slug,
        difficulty: (fm.difficulty || 'beginner') as AllowedOfficialProjectDifficulty,
        topics: fm.skills || [],
        status: 'published' as AllowedOfficialProjectStatus,
        content: '',
        seo: fm.seo || {
          title: fm.title || slug,
          description: fm.description || '',
          keywords: fm.skills || [],
        },
        skills: fm.skills || [],
        roadmapIds: fm.roadmapIds || [],
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date(),
      };
    })
    .sort((a, b) => a.order - b.order);
}

export async function officialProjectDetails(projectSlug: string) {
  const all = getAllLocalProjects();
  return all.find((p) => p.slug === projectSlug) || null;
}

type ListOfficialProjectsQuery = {
  roadmapId?: string;
};

export async function listOfficialProjects(
  query: ListOfficialProjectsQuery = {},
): Promise<OfficialProjectDocument[]> {
  try {
    const all = getAllLocalProjects();
    if (query.roadmapId) {
      return all.filter((p) => p.roadmapIds.includes(query.roadmapId!));
    }
    return all;
  } catch {
    return [];
  }
}

export function isNewProject(createdAt: Date) {
  return (
    createdAt &&
    DateTime.now().diff(DateTime.fromJSDate(new Date(createdAt)), 'days').days <
      45
  );
}

export async function getRoadmapsProjects(): Promise<
  Record<string, OfficialProjectDocument[]>
> {
  const projects = await listOfficialProjects();
  const roadmapsProjects: Record<string, OfficialProjectDocument[]> = {};

  projects.forEach((project) => {
    project.roadmapIds.forEach((roadmapId) => {
      if (!roadmapsProjects[roadmapId]) {
        roadmapsProjects[roadmapId] = [];
      }

      roadmapsProjects[roadmapId].push(project);
    });
  });

  return roadmapsProjects;
}
