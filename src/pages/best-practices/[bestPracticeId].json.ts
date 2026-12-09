import type { APIRoute } from 'astro';
import { getBestPractice } from '../../lib/roadmaps';

export const prerender = false;

export const GET: APIRoute = async function ({ params }) {
  const { bestPracticeId } = params;
  if (!bestPracticeId) {
    return new Response('Best practice ID is required', { status: 400 });
  }

  const bp = await getBestPractice(bestPracticeId);
  if (!bp) {
    return new Response('Best practice not found', { status: 404 });
  }

  return new Response(JSON.stringify(bp), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
};
