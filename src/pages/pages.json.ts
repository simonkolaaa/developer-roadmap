import { getAllBestPractices } from '../lib/best-practice';
import { getAllVideos } from '../lib/video';
import {
  listOfficialBeginnerRoadmaps,
  listOfficialRoadmaps,
} from '../queries/official-roadmap';

export async function GET() {
  const videos = await getAllVideos();
  const mainRoadmaps = await listOfficialRoadmaps();
  const beginnerRoadmaps = await listOfficialBeginnerRoadmaps();
  const bestPractices = await getAllBestPractices();

  const roadmaps = [...mainRoadmaps, ...beginnerRoadmaps];
  const seenUrls = new Set<string>();

  const roadmapPages = roadmaps
    .map((roadmap) => {
      const url = `/${roadmap.slug}`;
      if (seenUrls.has(url)) return null;
      seenUrls.add(url);

      return {
        id: roadmap.slug,
        url,
        title: roadmap.title.card || roadmap.title.page,
        shortTitle: roadmap.title.card || roadmap.title.page,
        description: roadmap.description,
        group: 'Roadmaps',
        metadata: {
          tags:
            roadmap.type === 'role' ? ['role-roadmap'] : ['skill-roadmap'],
        },
        renderer: 'editor',
      };
    })
    .filter(Boolean);

  return new Response(
    JSON.stringify([
      ...roadmapPages,
      ...bestPractices.map((bestPractice) => ({
        id: bestPractice.id,
        url: `/best-practices/${bestPractice.id}`,
        title: bestPractice.frontmatter.title || bestPractice.frontmatter.briefTitle,
        shortTitle: bestPractice.frontmatter.briefTitle,
        description: bestPractice.frontmatter.briefDescription,
        group: 'Best Practices',
      })),
      ...videos.map((video) => ({
        id: video.id,
        url: `/videos/${video.id}`,
        title: video.frontmatter.title,
        shortTitle: video.frontmatter.title,
        group: 'Videos',
      })),
    ]),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );
}
