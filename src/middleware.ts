import { defineMiddleware } from 'astro:middleware';

const CACHEABLE_CONTENT_TYPES = ['text/html', 'application/json'];

function withEdgeCache(
  response: Response,
  request: Request,
  pathname: string,
): Response {
  if (
    request.method !== 'GET' ||
    pathname.startsWith('/api/') ||
    response.status !== 200 ||
    response.headers.has('Cache-Control')
  ) {
    return response;
  }
  const ct = response.headers.get('Content-Type') || '';
  if (CACHEABLE_CONTENT_TYPES.some((t) => ct.includes(t))) {
    const headers = new Headers(response.headers);
    headers.set(
      'Cache-Control',
      'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400',
    );
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
  return response;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, search } = context.url;

  if (pathname.startsWith('/r/')) {
    return context.redirect('/my-roadmap', 301);
  }

  context.locals.lang =
    pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'it';
  context.locals.originalPathname = pathname + search;

  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_astro/') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/apple-touch-icon') ||
    pathname.startsWith('/icon-') ||
    pathname.startsWith('/site.webmanifest')
  ) {
    return next();
  }

  const res = await next();
  return withEdgeCache(res, context.request, pathname);
});
