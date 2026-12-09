import path from 'node:path';
import fs from 'node:fs/promises';

const SITE_URL = 'https://my-dev-roadmap.vercel.app';

async function getRoadmapIds() {
  return fs.readdir(path.join(process.cwd(), 'src/data/roadmaps'));
}

async function getBestPracticesIds() {
  return fs.readdir(path.join(process.cwd(), 'src/data/best-practices'));
}

export function shouldIndexPage(pageUrl) {
  return ![
    `${SITE_URL}/404`,
    `${SITE_URL}/my-roadmap`,
  ].includes(pageUrl);
}

export async function serializeSitemap(item) {
  const highPriorityPages = [
    SITE_URL,
    `${SITE_URL}/about`,
    `${SITE_URL}/roadmaps`,
    `${SITE_URL}/best-practices`,
    `${SITE_URL}/videos`,
    ...(await getRoadmapIds()).map((id) => `${SITE_URL}/${id}`),
    ...(await getBestPracticesIds()).map(
      (id) => `${SITE_URL}/best-practices/${id}`,
    ),
  ];

  for (const pageUrl of highPriorityPages) {
    if (item.url === pageUrl) {
      return {
        ...item,
        changefreq: 'monthly',
        priority: 1,
      };
    }
  }

  if (item.url.startsWith(`${SITE_URL}/videos`)) {
    return {
      ...item,
      changefreq: 'monthly',
      priority: 0.9,
    };
  }

  return undefined;
}
