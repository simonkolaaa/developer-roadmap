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
  '/privacy-policy',
  '/cookie-policy',
];

test.describe('Dev.Roadmaps v2 full route, GDPR, mobile & functionality suite', () => {
  test('all core pages return <400 with zero console/page errors in IT and EN', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (
        msg.type() === 'error' &&
        !/compute-pressure/i.test(msg.text())
      ) {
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

  test('all 75 roadmaps + 5 best practices JSON data endpoints return 200', async ({
    request,
  }) => {
    test.setTimeout(120_000);
    expect(roadmapSlugs.length).toBe(75);
    expect(bpSlugs.length).toBe(5);

    const getOk = async (url: string) => {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          return await request.get(url);
        } catch (err) {
          if (attempt === 2) throw err;
          await new Promise((r) => setTimeout(r, 250));
        }
      }
      throw new Error(`Unreachable ${url}`);
    };

    for (const slug of roadmapSlugs) {
      const res = await getOk(`/${slug}.json`);
      expect(res.status(), `Failed /${slug}.json`).toBe(200);
      const data = await res.json();
      expect(data?.tree?.sections?.length ?? 0, `Empty sections on /${slug}.json`).toBeGreaterThan(0);
    }

    for (const bp of bpSlugs) {
      const res = await getOk(`/best-practices/${bp}.json`);
      expect(res.status(), `Failed /best-practices/${bp}.json`).toBe(200);
      const data = await res.json();
      expect(data?.tree?.sections?.length ?? 0, `Empty sections on BP ${bp}`).toBeGreaterThan(0);
    }
  });

  test('all 12 personal roadmaps, all 5 best practices, and representative community roadmaps render HTML in IT and EN', async ({
    request,
  }) => {
    test.setTimeout(360_000);
    const getOk = async (url: string) => {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          return await request.get(url);
        } catch (err) {
          if (attempt === 2) throw err;
          await new Promise((r) => setTimeout(r, 250));
        }
      }
      throw new Error(`Unreachable ${url}`);
    };

    const htmlRoadmaps = [
      'fondamenti-programmazione',
      'programmazione-oggetti',
      'python',
      'javascript',
      'java',
      'go',
      'rust',
      'backend-nodejs',
      'frontend-avanzato',
      'sviluppo-web-database',
      'cybersecurity',
      'maturita',
      'frontend',
      'backend',
      'devops',
      'docker',
      'kubernetes',
      'react',
      'postgresql-dba',
      'ai-engineer',
      'ux-design',
      'blockchain',
    ];

    for (const slug of htmlRoadmaps) {
      for (const url of [`/${slug}`, `/en/${slug}`]) {
        const res = await getOk(url);
        expect(res.status(), `Failed ${url}`).toBeLessThan(400);
      }
      const firstTopic = getFirstTopicId(slug);
      if (firstTopic) {
        const tRes = await getOk(`/${slug}/${firstTopic}`);
        expect(tRes.status(), `Failed /${slug}/${firstTopic}`).toBeLessThan(400);
      }
    }

    for (const bp of bpSlugs) {
      for (const url of [`/best-practices/${bp}`, `/en/best-practices/${bp}`]) {
        const res = await getOk(url);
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
    test.setTimeout(360_000);
    const checked = new Set<string>();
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
      for (const href of hrefs.slice(0, 15)) {
        const clean = href.split('#')[0] || '/';
        if (checked.has(clean)) continue;
        checked.add(clean);
        const res = await request.get(clean);
        expect(res.status(), `Broken internal link ${clean} from ${startUrl}`).toBeLessThan(400);
      }
    }
  });

  test('renderer opens topic drawer with explanation on click', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      sessionStorage.setItem('intro_played', 'true');
      localStorage.setItem(
        'dev-roadmaps-consent',
        JSON.stringify({
          version: '2026-12',
          necessary: true,
          embeds: false,
          expiresAt: Date.now() + 86_400_000,
        }),
      );
    });
    await page.goto('/maturita', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-hydrated="true"]').waitFor({ state: 'attached', timeout: 15_000 });
    await expect(page.locator('.react-flow')).toBeVisible({ timeout: 15_000 });
    const firstNode = page.locator('[data-testid^="roadmap-node-"]').first();
    await expect(firstNode).toBeVisible({ timeout: 15_000 });
    await firstNode.click();
    const drawer = page.locator('aside');
    await expect(drawer).toBeVisible();
    await expect
      .poll(async () => (await drawer.innerText()).trim().length, { timeout: 10_000 })
      .toBeGreaterThan(30);
    const overflow = await page.evaluate(() => document.body.style.overflow);
    expect(overflow).toBe('hidden');
  });

  test('HUD shows projects link, active Roadmaps nav, lazy contentOnly endpoint, and subtopic breadcrumb', async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    // Single-language lazy endpoint check
    const contentRes = await request.get('/maturita.json?contentOnly=1&lang=it');
    expect(contentRes.status()).toBe(200);
    const contentJson = await contentRes.json();
    expect(Object.keys(contentJson.content || {}).length).toBeGreaterThan(5);
    const sampleEntry = Object.values(contentJson.content)[0] as Record<string, unknown>;
    expect(sampleEntry.it).toBeDefined();
    expect(sampleEntry.en).toBeUndefined();

    // Active navbar & HUD projects link on /frontend
    await page.addInitScript(() => {
      sessionStorage.setItem('intro_played', 'true');
    });
    await page.goto('/frontend', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-hydrated="true"]').waitFor({ state: 'attached', timeout: 15_000 });
    const projectsLink = page.getByTestId('hud-projects-link');
    await expect(projectsLink).toBeVisible();
    const navRoadmaps = page.locator('#floating-nav nav a', { hasText: 'Roadmaps' });
    await expect(navRoadmaps).toHaveClass(/bg-violet-500\/20/);

    // Subtopic click opens drawer with breadcrumb back to parent
    const subNode = page.locator('[data-testid^="roadmap-subnode-"]').first();
    if ((await subNode.count()) > 0) {
      await subNode.click();
      await expect(page.getByTestId('drawer-parent-breadcrumb')).toBeVisible();
      await page.getByTestId('status-learning-btn').click();
    }
  });

  test('IT/EN language switcher toggles UI text and keeps route', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      sessionStorage.setItem('intro_played', 'true');
    });
    await page.goto('/roadmaps', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText(/Archivio Roadmaps/i);

    await page.getByTestId('lang-switch-en').click();
    await page.waitForURL('**/en/roadmaps');
    await expect(page.locator('h1')).toContainText(/Roadmaps Archive/i);
  });

  test('manual generator creates, saves, and loads in /my-roadmap', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      sessionStorage.setItem('intro_played', 'true');
    });
    await page.goto('/ai', { waitUntil: 'domcontentloaded' });
    await page
      .locator('[data-testid="roadmap-generator"][data-hydrated="true"]')
      .waitFor({ state: 'attached', timeout: 15_000 });
    await page.getByTestId('tab-manual').click();
    const titleInput = page.getByTestId('manual-title-input');
    await titleInput.fill('Playwright Custom Track');
    await expect(titleInput).toHaveValue('Playwright Custom Track');
    await page.getByTestId('gen-save-btn').click();

    await page.goto('/my-roadmap', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Playwright Custom Track', {
      timeout: 15_000,
    });
  });

  test('POST /api/generate-roadmap returns 400 on empty topic', async ({
    request,
  }) => {
    const res = await request.post('/api/generate-roadmap', {
      data: { topic: '   ', level: 'beginner', lang: 'it' },
    });
    expect(res.status()).toBe(400);
  });

  test('/favicon.svg returns 200 and map hides React Flow attribution, toggles legend, and shows personal notes', async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    const favRes = await request.get('/favicon.svg');
    expect(favRes.status()).toBe(200);
    expect(await favRes.text()).toContain('linearGradient');

    await page.addInitScript(() => {
      sessionStorage.setItem('intro_played', 'true');
      localStorage.setItem(
        'dev-roadmaps-consent',
        JSON.stringify({
          version: '2026-12',
          necessary: true,
          embeds: false,
          expiresAt: Date.now() + 86_400_000,
        }),
      );
    });
    await page.goto('/maturita', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-hydrated="true"]').waitFor({ state: 'attached', timeout: 15_000 });
    await expect(page.locator('.react-flow')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.react-flow__attribution')).toHaveCount(0);

    // Legend toggle works cleanly
    await page.getByTestId('map-legend-toggle').click();
    await expect(page.getByTestId('map-legend-panel')).toBeVisible();
    await page.getByTestId('map-legend-toggle').click();

    // Focus Modulo 01 button works
    await expect(page.getByTestId('map-focus-start-btn')).toBeVisible();

    // Click first node -> drawer shows "Dal mio studio" highlight
    await page.locator('[data-testid^="roadmap-node-"]').first().click();
    await expect(page.getByTestId('drawer-personal-tip')).toBeVisible();
  });

  test('/search-index.json returns compact payload under 25 KB', async ({
    request,
  }) => {
    const res = await request.get('/search-index.json');
    expect(res.status()).toBe(200);
    const body = await res.text();
    const byteSize = Buffer.byteLength(body, 'utf8');
    expect(byteSize).toBeLessThan(25 * 1024);
    const json = JSON.parse(body);
    expect(Array.isArray(json)).toBe(true);
    expect(json.length).toBeGreaterThanOrEqual(75);
  });

  test('bookmark toggle saves to localStorage without navigating and appears in /my-roadmap', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      sessionStorage.setItem('intro_played', 'true');
    });
    await page.goto('/best-practices', { waitUntil: 'domcontentloaded' });
    const favBtn = page.locator('button[data-is-favorite]').first();
    await expect(favBtn).toBeVisible({ timeout: 15_000 });
    await favBtn.click();
    expect(page.url()).toContain('/best-practices');
    await expect(favBtn).toHaveAttribute('data-is-favorite', 'true');

    await page.goto('/my-roadmap', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('saved-bookmarks-section')).toBeVisible({
      timeout: 15_000,
    });
  });

  test('mobile 390x844 has no horizontal overflow, working hamburger drawer, and list view default', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !/compute-pressure/i.test(msg.text())) {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      sessionStorage.setItem('intro_played', 'true');
    });

    for (const route of ['/', '/roadmaps', '/about', '/maturita']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `Horizontal overflow on ${route} at 390px`).toBeLessThanOrEqual(1);
    }

    // Check mobile hamburger drawer
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const toggle = page.locator('#nav-mobile-toggle');
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    // Check /maturita defaults to list view on mobile (graph canvas not rendered initially)
    await page.goto('/maturita', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-hydrated="true"]').waitFor({ state: 'attached', timeout: 15_000 });
    await expect(page.locator('[data-testid^="roadmap-node-"]')).toHaveCount(0);

    expect(errors, `Mobile console/page errors: ${errors.join('\n')}`).toEqual([]);
  });
});
