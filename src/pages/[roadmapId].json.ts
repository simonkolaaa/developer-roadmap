import type { APIRoute } from 'astro';
import { getRoadmap } from '../lib/roadmaps';

export const prerender = false;

export const GET: APIRoute = async function ({ params }) {
  const { roadmapId } = params;
  if (!roadmapId) {
    return new Response('Roadmap ID is required', { status: 400 });
  }

  const roadmap = await getRoadmap(roadmapId);
  if (!roadmap) {
    return new Response('Roadmap not found', { status: 404 });
  }

  return new Response(JSON.stringify(roadmap), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
