import { getRoadmapsIndex, listBestPractices } from '../lib/roadmaps';

export async function GET() {
  const roadmaps = getRoadmapsIndex();
  const bestPractices = listBestPractices();

  const items = [
    ...roadmaps.map((r) => ({
      id: r.slug,
      url: `/${r.slug}`,
      title: r.frontmatter.title.it,
      titleEn: r.frontmatter.title.en,
      group:
        r.frontmatter.source === 'personal' ? 'Percorsi Personali' : 'Core',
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
  ];

  return new Response(JSON.stringify(items), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control':
        'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
