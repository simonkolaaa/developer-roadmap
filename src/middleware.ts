import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (context, next) => {
  // Preserve locale/originalPathname when Astro re-runs middleware after context.rewrite()
  if (context.locals.originalPathname) {
    return next();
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
  return next();
});
