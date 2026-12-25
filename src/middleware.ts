import { defineMiddleware } from 'astro:middleware';

const CACHEABLE_CONTENT_TYPES = ['text/html', 'application/json'];

function withEdgeCache(response: Response, request: Request, pathname: string): Response {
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
  // Preserve locale/originalPathname when Astro re-runs middleware after context.rewrite()
  if (context.locals.originalPathname) {
    const res = await next();
    return withEdgeCache(res, context.request, context.url.pathname);
  }

  const { pathname, search } = context.url;

  // Never rewrite API endpoints or static asset directories
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_astro/') ||
    pathname.startsWith('/fonts/') ||
    pathname.startsWith('/img/') ||
    pathname.startsWith('/og-images/') ||
    pathname.startsWith('/local-maps/') ||
    pathname.startsWith('/manifest/')
  ) {
    context.locals.lang = 'it';
    return next();
  }

  // Only rewrite when /en prefix is present (avoids rewrite loops)
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    context.locals.lang = 'en';
    context.locals.originalPathname = pathname + search;
    const stripped = pathname === '/en' ? '/' : pathname.slice(3) || '/';
    return context.rewrite(`${stripped}${search}`);
  }

  context.locals.lang = 'it';
  context.locals.originalPathname = pathname + search;
  const res = await next();
  return withEdgeCache(res, context.request, pathname);
});
