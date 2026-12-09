import { listBestPractices, listRoadmaps } from '../lib/roadmaps';
import { getAllVideos } from '../lib/video';

export const prerender = false;

export async function GET() {
  const videos = await getAllVideos();
  const roadmaps = listRoadmaps();
  const bestPractices = listBestPractices();

  return new Response(
    JSON.stringify([
      ...roadmaps.map((roadmap) => ({
        id: roadmap.slug,
        url: `/${roadmap.slug}`,
        title: roadmap.frontmatter.title.it,
        titleEn: roadmap.frontmatter.title.en,
        shortTitle: roadmap.frontmatter.title.it,
        description: roadmap.frontmatter.brief.it,
        group: 'Roadmaps',
        metadata: {
          tags: [
            roadmap.frontmatter.type === 'role'
              ? 'role-roadmap'
              : 'skill-roadmap',
            roadmap.frontmatter.source,
          ],
        },
      })),
      ...bestPractices.map((bp) => ({
        id: bp.slug,
        url: `/best-practices/${bp.slug}`,
        title: bp.frontmatter.title.it,
        titleEn: bp.frontmatter.title.en,
        shortTitle: bp.frontmatter.title.it,
        description: bp.frontmatter.brief.it,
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
    },
  );
}
