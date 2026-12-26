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
  site: 'https://developer-roadmap-simonkola.vercel.app/',
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  redirects: {
    '/ai-tutor': {
      status: 301,
      destination: '/ai',
    },
    '/ai/chat': {
      status: 301,
      destination: '/ai',
    },
    '/r': {
      status: 301,
      destination: '/my-roadmap',
    },
    '/local/fondamenti-programmazione': {
      status: 301,
      destination: '/fondamenti-programmazione',
    },
    '/local/programmazione-oggetti': {
      status: 301,
      destination: '/programmazione-oggetti',
    },
    '/local/java': {
      status: 301,
      destination: '/java',
    },
    '/local/python': {
      status: 301,
      destination: '/python',
    },
    '/local/rust': {
      status: 301,
      destination: '/rust',
    },
    '/local/go': {
      status: 301,
      destination: '/go',
    },
    '/local/javascript': {
      status: 301,
      destination: '/javascript',
    },
    '/local/sviluppo-web-database': {
      status: 301,
      destination: '/sviluppo-web-database',
    },
    '/local/frontend-avanzato': {
      status: 301,
      destination: '/frontend-avanzato',
    },
    '/local/backend-nodejs': {
      status: 301,
      destination: '/backend-nodejs',
    },
    '/local/cybersecurity': {
      status: 301,
      destination: '/cybersecurity',
    },
    '/local/maturita': {
      status: 301,
      destination: '/maturita',
    },
    '/golang': {
      status: 301,
      destination: '/go',
    },
    '/cyber-security': {
      status: 301,
      destination: '/cybersecurity',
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
              'https://developer-roadmap-simonkola.vercel.app',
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
  output: 'static',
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
    server: {
      watch: {
        ignored: [
          '**/IT-notes/**',
          '**/IT_notes/**',
          '**/temp_it_repo/**',
          '**/test-results/**',
          '**/playwright-report/**',
        ],
      },
    },
    ssr: {
      noExternal: ['lucide-react'],
    },
  },
});
