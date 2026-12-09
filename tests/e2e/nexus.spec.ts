import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

function readDirNames(dir: string): string[] {
  const full = path.resolve(process.cwd(), dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((d) => fs.statSync(path.join(full, d)).isDirectory())
    .sort();
}

function getFirstTopicId(slug: string): string | null {
  try {
    const raw = fs.readFileSync(
      path.resolve(process.cwd(), 'src/data/roadmaps', slug, `${slug}.json`),
      'utf8',
    );
    const json = JSON.parse(raw);
    return json?.sections?.[0]?.topics?.[0]?.id ?? null;
  } catch {
    return null;
  }
}

const roadmapSlugs = readDirNames('src/data/roadmaps');
const bpSlugs = readDirNames('src/data/best-practices');
const firstVideoSlug =
  fs
    .readdirSync(path.resolve(process.cwd(), 'src/data/videos'))
    .find((f) => f.endsWith('.md'))
    ?.replace(/\.md$/, '') || 'acid-explained';

const staticPages = [
  '/',
  '/roadmaps',
  '/best-practices',
  '/videos',
  `/videos/${firstVideoSlug}`,
  '/about',
  '/ai',
  '/my-roadmap',
  '/changelog',
  '/get-started',
];

test.describe('NEXUS v2 full route & functionality suite', () => {
  test('all core pages return <400 with zero console/page errors in IT and EN', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    for (const p of staticPages) {
      for (const prefix of ['', '/en']) {
        const target = prefix === '/en' && p === '/' ? '/en' : `${prefix}${p}`;
        const res = await page.goto(target, { waitUntil: 'domcontentloaded' });
        expect(res?.status(), `Failed route ${target}`).toBeLessThan(400);
      }
    }

    expect(errors, `Errors found: ${errors.join('\n')}`).toEqual([]);
  });

  test('every roadmap + first topic + every best practice opens in IT and EN', async ({
    request,
  }) => {
    expect(roadmapSlugs.length).toBeGreaterThanOrEqual(70);
    expect(bpSlugs.length).toBe(5);

    for (const slug of roadmapSlugs) {
      for (const url of [`/${slug}`, `/en/${slug}`]) {
        const res = await request.get(url);
        expect(res.status(), `Failed ${url}`).toBeLessThan(400);
      }
      const firstTopic = getFirstTopicId(slug);
      if (firstTopic) {
        const tRes = await request.get(`/${slug}/${firstTopic}`);
        expect(tRes.status(), `Failed /${slug}/${firstTopic}`).toBeLessThan(400);
      }
    }

    for (const bp of bpSlugs) {
      for (const url of [`/best-practices/${bp}`, `/en/best-practices/${bp}`]) {
        const res = await request.get(url);
        expect(res.status(), `Failed ${url}`).toBeLessThan(400);
      }
    }
  });

  test('404 page works cleanly', async ({ request }) => {
    const res = await request.get('/non-esiste-affatto-xyz');
    expect(res.status()).toBe(404);
  });

  test('crawls internal links on Home and /roadmaps (IT and EN)', async ({
    page,
    request,
  }) => {
    for (const startUrl of ['/', '/roadmaps', '/en', '/en/roadmaps']) {
      await page.goto(startUrl, { waitUntil: 'domcontentloaded' });
      const hrefs = await page.$$eval('a[href^="/"]', (els) =>
        Array.from(
          new Set(
            els
              .map((a) => a.getAttribute('href') || '')
              .filter((h) => h.startsWith('/') && !h.startsWith('//')),
          ),
        ),
      );
      expect(hrefs.length).toBeGreaterThan(5);
      for (const href of hrefs.slice(0, 45)) {
        const clean = href.split('#')[0] || '/';
        const res = await request.get(clean);
        expect(res.status(), `Broken internal link ${clean} from ${startUrl}`).toBeLessThan(400);
      }
    }
  });

  test('renderer opens topic drawer with explanation on click', async ({
    page,
  }) => {
    await page.goto('/maturita', { waitUntil: 'networkidle' });
    const firstNode = page.locator('[data-testid^="roadmap-node-"]').first();
    await expect(firstNode).toBeVisible();
    await firstNode.click();
    const drawer = page.locator('aside');
    await expect(drawer).toBeVisible();
    const text = await drawer.innerText();
    expect(text.trim().length).toBeGreaterThan(30);
  });

  test('IT/EN language switcher toggles UI text and keeps route', async ({
    page,
  }) => {
    await page.goto('/roadmaps', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText(/Archivio Roadmaps/i);

    await page.getByTestId('lang-switch-en').click();
    await page.waitForURL('**/en/roadmaps');
    await expect(page.locator('h1')).toContainText(/Roadmaps Archive/i);
  });

  test('manual generator creates, saves, and loads in /my-roadmap', async ({
    page,
  }) => {
    await page.goto('/ai', { waitUntil: 'networkidle' });
    await page.getByTestId('tab-manual').click();
    const titleInput = page.getByTestId('manual-title-input');
    await titleInput.fill('Playwright Custom Track');
    await page.getByTestId('gen-save-btn').click();

    await page.goto('/my-roadmap', { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toContainText('Playwright Custom Track');
  });

  test('POST /api/generate-roadmap returns 400 on empty topic', async ({
    request,
  }) => {
    const res = await request.post('/api/generate-roadmap', {
      data: { topic: '   ', level: 'beginner', lang: 'it' },
    });
    expect(res.status()).toBe(400);
  });
});
