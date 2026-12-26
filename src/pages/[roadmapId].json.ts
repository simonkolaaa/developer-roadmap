import type { APIRoute } from 'astro';
import { getRoadmap } from '../lib/roadmaps';

export const prerender = false;

export const GET: APIRoute = async function ({ params, url }) {
  const { roadmapId } = params;
  if (!roadmapId) {
    return new Response('Roadmap ID is required', { status: 400 });
  }

  const roadmap = await getRoadmap(roadmapId);
  if (!roadmap) {
    return new Response('Roadmap not found', { status: 404 });
  }

  if (url.searchParams.get('contentOnly') === '1') {
    const langParam = url.searchParams.get('lang') === 'en' ? 'en' : 'it';
    const localized: Record<string, Record<string, unknown>> = {};
    for (const [id, entry] of Object.entries(roadmap.content)) {
      const primary = entry[langParam] ?? entry.it ?? entry.en;
      localized[id] = {
        [langParam]: primary,
        links: entry.links,
        ...(entry.diagram ? { diagram: entry.diagram } : {}),
        ...(entry.notePath ? { notePath: entry.notePath } : {}),
        ...(entry.personalTip ? { personalTip: entry.personalTip } : {}),
      };
    }

    return new Response(JSON.stringify({ content: localized }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control':
          'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  }

  return new Response(JSON.stringify(roadmap), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
