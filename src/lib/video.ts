export interface MarkdownFileType<T = Record<string, any>> {
  frontmatter: T;
  file: string;
  url?: string;
  rawContent?: () => string;
  compiledContent?: () => string;
}

export interface VideoFrontmatter {
  title: string;
  description: string;
  authorId: string;
  seo: {
    title: string;
    description: string;
  };
  isNew: boolean;
  duration: string;
  date: string;
  sitemap: {
    priority: number;
    changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly';
  };
  tags: string[];
}

export type VideoFileType = MarkdownFileType<VideoFrontmatter> & {
  id: string;
};

function videoPathToId(filePath: string): string {
  const fileName = filePath.split('/').pop() || '';
  return fileName.replace('.md', '');
}

const g = globalThis as typeof globalThis & {
  __devRoadmapsVideosCache?: VideoFileType[];
};

const allVideoModules = import.meta.glob<VideoFileType>('/src/data/videos/*.md', {
  eager: true,
});

export async function getAllVideos(): Promise<VideoFileType[]> {
  if (g.__devRoadmapsVideosCache) {
    return g.__devRoadmapsVideosCache;
  }

  const enrichedVideos = Object.values(allVideoModules)
    .map((videoFile) => ({
      ...videoFile,
      id: videoPathToId(videoFile.file),
    }))
    .sort(
      (a, b) =>
        new Date(b.frontmatter.date).valueOf() -
        new Date(a.frontmatter.date).valueOf(),
    );

  g.__devRoadmapsVideosCache = enrichedVideos;
  return enrichedVideos;
}

export async function getVideoById(id: string): Promise<VideoFileType> {
  const all = await getAllVideos();
  const found = all.find((videoFile) => videoFile.id === id);
  if (!found) {
    throw new Error(`Video with ID ${id} not found`);
  }
  return found;
}
