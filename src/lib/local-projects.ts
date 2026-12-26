import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

export interface LocalProjectItem {
  slug: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  nature: string;
  skills: string[];
  roadmapIds: string[];
  isNew: boolean;
  sort: number;
  body: string;
}

const projectFiles = import.meta.glob<string>('/src/data/projects/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const g = globalThis as typeof globalThis & {
  __devRoadmapsProjectsCache?: LocalProjectItem[];
};

export function listAllLocalProjects(): LocalProjectItem[] {
  if (g.__devRoadmapsProjectsCache) return g.__devRoadmapsProjectsCache;

  const list: LocalProjectItem[] = [];
  for (const [filePath, raw] of Object.entries(projectFiles)) {
    const slug = filePath.split('/').pop()?.replace(/\.md$/, '') || '';
    if (!slug) continue;
    try {
      const parsed = matter(raw);
      const fm = parsed.data as any;
      list.push({
        slug,
        title: String(fm.title || slug),
        description: String(fm.description || ''),
        difficulty:
          fm.difficulty === 'intermediate' || fm.difficulty === 'advanced'
            ? fm.difficulty
            : 'beginner',
        nature: String(fm.nature || 'Project'),
        skills: Array.isArray(fm.skills) ? fm.skills.map(String) : [],
        roadmapIds: Array.isArray(fm.roadmapIds)
          ? fm.roadmapIds.map(String)
          : [],
        isNew: Boolean(fm.isNew),
        sort: Number(fm.sort ?? 999),
        body: parsed.content.trim(),
      });
    } catch {
      // skip invalid project file
    }
  }

  g.__devRoadmapsProjectsCache = list.sort((a, b) => a.sort - b.sort);
  return g.__devRoadmapsProjectsCache;
}

export function listProjectsForRoadmap(roadmapId: string): LocalProjectItem[] {
  return listAllLocalProjects().filter((p) =>
    p.roadmapIds.includes(roadmapId),
  );
}

// Keep unused fs/path out of client/SSR pitfalls if needed
void fs;
void path;
