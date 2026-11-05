// https://astro.build/config
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import { defineConfig } from 'astro/config';
import rehypeExternalLinks from 'rehype-external-links';
import { serializeSitemap, shouldIndexPage } from './sitemap.mjs';
import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://astro.build/config
export default defineConfig({
  site: 'https://simonkolaaa.github.io/',
  redirects: {
    '/devops/devops-engineer': {
      status: 301,
      destination: '/devops',
    },
    '/ai-tutor': {
      status: 301,
      destination: '/ai',
    },
    '/ai/chat': {
      status: 301,
      destination: '/ai',
    },
    '/aws-best-practices': {
      status: 301,
      destination: '/best-practices/aws',
    },
    '/backend-performance-best-practices': {
      status: 301,
      destination: '/best-practices/backend-performance',
    },
    '/frontend-performance-best-practices': {
      status: 301,
      destination: '/best-practices/frontend-performance',
    },
    '/api-security-best-practices': {
      status: 301,
      destination: '/best-practices/api-security',
    },
    '/code-review-best-practices': {
      status: 301,
      destination: '/best-practices/code-review',
    },
  },
  markdown: {
    shikiConfig: {
      theme: 'dracula',
    },
    rehypePlugins: [
      [
        rehypeExternalLinks,
        {
          target: '_blank',
          rel: function (element) {
            const href = element.properties.href;
            const whiteListedStarts = [
              '/',
              '#',
              'mailto:',
              'https://simonkolaaa.github.io',
            ];
            if (whiteListedStarts.some((start) => href.startsWith(start))) {
              return [];
            }
            return 'noopener noreferrer nofollow';
          },
        },
      ],
    ],
  },
  output: 'server',
  adapter: vercel(),
  trailingSlash: 'never',
  integrations: [
    sitemap({
      filter: shouldIndexPage,
      serialize: serializeSitemap,
    }),
    react(),
  ],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '@roadmapsh/editor': path.resolve(
          __dirname,
          './src/lib/editor-stub.ts',
        ),
      },
    },
    ssr: {
      noExternal: [/^@roadmapsh\/editor.*$/, 'lucide-react'],
    },
  },
});
