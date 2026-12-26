import type { APIRoute } from 'astro';
import { getBestPractice } from '../../lib/roadmaps';

export const prerender = false;

export const GET: APIRoute = async function ({ params, url }) {
  const { bestPracticeId } = params;
  if (!bestPracticeId) {
    return new Response('Best practice ID is required', { status: 400 });
  }

  const bp = await getBestPractice(bestPracticeId);
  if (!bp) {
    return new Response('Best practice not found', { status: 404 });
  }

  if (url.searchParams.get('contentOnly') === '1') {
    const langParam = url.searchParams.get('lang') === 'en' ? 'en' : 'it';
    const localized: Record<string, Record<string, unknown>> = {};
    for (const [id, entry] of Object.entries(bp.content)) {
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

  return new Response(JSON.stringify(bp), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
};
