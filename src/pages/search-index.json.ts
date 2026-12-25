import { getRoadmapsIndex, listBestPractices } from '../lib/roadmaps';
import { getAllVideos } from '../lib/video';

export const prerender = false;

export async function GET() {
  const roadmaps = getRoadmapsIndex();
  const bestPractices = listBestPractices();
  const videos = await getAllVideos();

  const items = [
    ...roadmaps.map((r) => ({
      id: r.slug,
      url: `/${r.slug}`,
      title: r.frontmatter.title.it,
      titleEn: r.frontmatter.title.en,
      group: r.frontmatter.source === 'personal' ? 'Percorsi Personali' : 'Roadmaps',
      type: r.frontmatter.type,
    })),
    ...bestPractices.map((bp) => ({
      id: bp.slug,
      url: `/best-practices/${bp.slug}`,
      title: bp.frontmatter.title.it,
      titleEn: bp.frontmatter.title.en,
      group: 'Best Practices',
      type: 'best-practice',
    })),
    ...videos.map((v) => ({
      id: v.id,
      url: `/videos/${v.id}`,
      title: v.frontmatter.title,
      titleEn: v.frontmatter.title,
      group: 'Video',
      type: 'video',
    })),
  ];

  return new Response(JSON.stringify(items), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
