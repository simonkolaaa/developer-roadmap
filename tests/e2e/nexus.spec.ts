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

const staticPages = [
  '/',
  '/roadmaps',
  '/best-practices',
  '/about',
  '/ai',
  '/my-roadmap',
  '/changelog',
  '/get-started',
  '/privacy-policy',
  '/cookie-policy',
];

test.describe('Dev.Roadmaps v3 — Streamlined 33+11, Phased 2D Regions, Split-Screen Modal & WebGL', () => {
  test('all core pages return <400 with zero console/page errors in IT and EN', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !/compute-pressure/i.test(msg.text())) {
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

    // Hero WebGL canvas present on Home
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#hero-webgl-canvas')).toBeAttached();

    expect(errors, `Errors found: ${errors.join('\n')}`).toEqual([]);
  });

  test('all 33 roadmaps + 11 best practices JSON endpoints return 200', async ({
    request,
  }) => {
    test.setTimeout(60_000);
    expect(roadmapSlugs.length).toBe(33);
    expect(bpSlugs.length).toBe(11);

    for (const slug of roadmapSlugs) {
      const res = await request.get(`/${slug}.json`);
      expect(res.status(), `Failed /${slug}.json`).toBe(200);
      const data = await res.json();
      expect(data?.tree?.sections?.length ?? 0).toBeGreaterThan(0);
    }

    for (const bp of bpSlugs) {
      const res = await request.get(`/best-practices/${bp}.json`);
      expect(res.status(), `Failed /best-practices/${bp}.json`).toBe(200);
      const data = await res.json();
      expect(data?.tree?.sections?.length ?? 0).toBeGreaterThan(0);
    }
  });

  test('all 33 roadmaps and 11 best practices render HTML in IT and EN', async ({
    request,
  }) => {
    test.setTimeout(240_000);
    const getWithResetRetry = async (url: string) => {
      try {
        return await request.get(url, { headers: { Connection: 'close' } });
      } catch (err) {
        if (err instanceof Error && err.message.includes('ECONNRESET')) {
          return await request.get(url, { headers: { Connection: 'close' } });
        }
        throw err;
      }
    };
    for (const slug of roadmapSlugs) {
      for (const url of [`/${slug}`, `/en/${slug}`]) {
        const res = await getWithResetRetry(url);
        expect(res.status(), `Failed ${url}`).toBeLessThan(400);
      }
    }
    for (const bp of bpSlugs) {
      for (const url of [`/best-practices/${bp}`, `/en/best-practices/${bp}`]) {
        const res = await getWithResetRetry(url);
        expect(res.status(), `Failed ${url}`).toBeLessThan(400);
      }
    }
  });

  test('404 page works cleanly', async ({ request }) => {
    const res = await request.get('/non-esiste-affatto-xyz');
    expect(res.status()).toBe(404);
  });

  test('phased 2D regions map, Stage Bar, ?topic= deep link, Legend, and Dal mio studio', async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    const favRes = await request.get('/favicon.svg');
    expect(favRes.status()).toBe(200);

    await page.addInitScript(() => {
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsIntroPlayed = true;
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsTourPlayed = true;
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
    await expect(page.locator('body')).toContainText('80/100');
    await expect(page.locator('a[href="/sistemi-e-reti"]').first()).toBeVisible();
    await expect(page.locator('a[href="/tpsit"]').first()).toBeVisible();
    await expect(page.locator('a[href="/gpoi"]').first()).toBeVisible();
    await expect(page.locator('.react-flow')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.react-flow__attribution')).toHaveCount(0);

    // Stage Bar defaults to Phase 1 (3 horizontal regions), MiniMap hidden in single-phase view
    await expect(page.getByTestId('phase-tab-0')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.react-flow__node-region')).toHaveCount(3);
    await expect(page.locator('.react-flow__minimap')).toHaveCount(0);
    await expect(page.locator('.react-flow__controls')).toHaveCount(0);
    await expect(page.getByTestId('map-zoom-in')).toBeVisible();
    await expect(page.getByTestId('map-zoom-out')).toBeVisible();

    // Toggle Full Map -> MiniMap becomes visible
    await page.getByTestId('phase-tab-all').click();
    const allCount = await page.locator('.react-flow__node-region').count();
    expect(allCount).toBeGreaterThan(3);
    await expect(page.locator('.react-flow__minimap')).toHaveCount(1);
    await page.getByTestId('phase-tab-0').click();
    await expect(page.locator('.react-flow__minimap')).toHaveCount(0);

    // Legend toggle
    await page.getByTestId('map-legend-toggle').click();
    await expect(page.getByTestId('map-legend-panel')).toBeVisible();
    await page.getByTestId('map-legend-toggle').click();

    // Click first topic node (py1 has explicit curated tip) -> centered modal renders in document.body portal above navbar
    await page.locator('[data-testid^="roadmap-node-"]').first().click();
    const modal = page.getByTestId('roadmap-node-modal');
    await expect(modal).toBeVisible();
    const zCheck = await page.evaluate(() => {
      const backdrop = document.querySelector('[data-testid="roadmap-drawer-backdrop"]') as HTMLElement | null;
      const nav = document.getElementById('floating-nav');
      return {
        isBodyChild: backdrop?.parentElement === document.body,
        drawerZ: Number(backdrop ? getComputedStyle(backdrop).zIndex : 0),
        navZ: Number(nav ? getComputedStyle(nav).zIndex : 0),
      };
    });
    expect(zCheck.isBodyChild).toBe(true);
    expect(zCheck.drawerZ).toBeGreaterThan(zCheck.navZ);
    await expect(page.getByTestId('drawer-personal-tip')).toBeVisible();
    await expect
      .poll(async () => (await modal.innerText()).trim().length, { timeout: 10_000 })
      .toBeGreaterThan(30);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    expect(page.url()).toContain('?topic=');

    // Close and open a node WITHOUT an explicit personal tip -> Dal mio studio must be hidden
    await page.keyboard.press('Escape');
    await page.getByTestId('roadmap-node-1-ecosistema-python-py2').click();
    await expect(modal).toBeVisible();
    await expect(page.getByTestId('drawer-personal-tip')).toHaveCount(0);

    // Deep-link ?topic=<id> opens centered modal directly on reload
    const firstTopic = getFirstTopicId('maturita');
    expect(firstTopic).toBeTruthy();
    await page.goto(`/maturita?topic=${firstTopic}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('roadmap-node-modal')).toBeVisible({ timeout: 15_000 });

    // Verify repaired "Perché Scrivere Test?" renders bullet list items and never ends with ":"
    await page.goto(
      '/fondamenti-programmazione?topic=04-testing-e-qualita-del-codice-02-perche-scrivere-test',
      { waitUntil: 'domcontentloaded' },
    );
    const testModal = page.getByTestId('roadmap-node-modal');
    await expect(testModal).toBeVisible({ timeout: 15_000 });
    await expect
      .poll(async () => await testModal.locator('.prose li').count(), { timeout: 10_000 })
      .toBeGreaterThanOrEqual(3);
    const proseText = (await testModal.locator('.prose').innerText()).trim();
    expect(proseText.endsWith(':')).toBe(false);
    // Inline code must not render literal backticks via ::before / ::after
    const codePseudo = await testModal.locator('.prose code').first().evaluate((el) => ({
      before: getComputedStyle(el, '::before').content,
      after: getComputedStyle(el, '::after').content,
    }));
    expect(codePseudo.before).toBe('none');
    expect(codePseudo.after).toBe('none');

    // Split-Screen Modal on desktop (node WITH vertical concept map diagram) vs Compact Centered Modal (WITHOUT diagram)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/sistemi-e-reti?topic=osi-7-layers', { waitUntil: 'domcontentloaded' });
    const splitModal = page.getByTestId('roadmap-node-modal');
    await expect(splitModal).toBeVisible({ timeout: 15_000 });
    await expect(splitModal).toHaveAttribute('data-layout', 'split');
    // "Copia link diretto al nodo" button must be completely removed
    await expect(splitModal).not.toContainText(/Copia link diretto al nodo|Copy direct node link/i);
    const diagramPane = page.getByTestId('modal-diagram-pane');
    await expect(diagramPane).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('mermaid-fullscreen-btn')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('mermaid-fit-btn')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('mermaid-completed-counter')).toContainText('(0/5)');
    // Wait for Mermaid SVG to render and auto-fit cleanly INSIDE mermaid-viewport without giant overflow
    await expect(page.getByTestId('mermaid-viewport').locator('svg')).toBeVisible({ timeout: 15_000 });
    await expect
      .poll(
        async () =>
          await page.evaluate(() => {
            const vp = document.querySelector('[data-testid="mermaid-viewport"]')?.getBoundingClientRect();
            const svg = document.querySelector('[data-testid="mermaid-viewport"] svg')?.getBoundingClientRect();
            if (!vp || !svg || svg.width <= 0 || svg.height <= 0) return null;
            return {
              fitsWidth: svg.width <= vp.width + 4,
              fitsHeight: svg.height <= vp.height + 4,
              insideTop: svg.top >= vp.top - 4,
              insideBottom: svg.bottom <= vp.bottom + 4,
            };
          }),
        { timeout: 10_000 },
      )
      .toEqual({
        fitsWidth: true,
        fitsHeight: true,
        insideTop: true,
        insideBottom: true,
      });
    // Verify side-by-side placement on desktop (diagram pane to the right, aligned at top)
    const splitBoxes = await page.evaluate(() => {
      const m = document.querySelector('[data-testid="roadmap-node-modal"]')!;
      const left = m.firstElementChild!.getBoundingClientRect();
      const right = document.querySelector('[data-testid="modal-diagram-pane"]')!.getBoundingClientRect();
      return { leftX: left.x, leftY: left.y, rightX: right.x, rightY: right.y };
    });
    expect(splitBoxes.rightX).toBeGreaterThan(splitBoxes.leftX + 200);
    expect(Math.abs(splitBoxes.rightY - splitBoxes.leftY)).toBeLessThan(80);
    await page.keyboard.press('Escape');

    // Compact centered modal on node WITHOUT diagram
    await page.getByTestId('roadmap-node-tcpip-encapsulation').click();
    await expect(splitModal).toHaveAttribute('data-layout', 'centered');
    await expect(page.getByTestId('modal-diagram-pane')).toHaveCount(0);
  });

  test('HUD shows projects link, active Roadmaps nav, lazy contentOnly endpoint, and subtopic breadcrumb', async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    const contentRes = await request.get('/maturita.json?contentOnly=1&lang=it');
    expect(contentRes.status()).toBe(200);
    const contentJson = await contentRes.json();
    const sampleEntry = Object.values(contentJson.content)[0] as Record<string, unknown>;
    expect(sampleEntry.it).toBeDefined();
    expect(sampleEntry.en).toBeUndefined();

    await page.addInitScript(() => {
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsIntroPlayed = true;
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsTourPlayed = true;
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
    await page.goto('/frontend', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-hydrated="true"]').waitFor({ state: 'attached', timeout: 15_000 });
    await expect(page.getByTestId('hud-projects-link')).toBeVisible();
    await expect(page.locator('#floating-nav nav a', { hasText: 'Roadmaps' })).toHaveClass(/bg-violet-500\/20/);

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
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsIntroPlayed = true;
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsTourPlayed = true;
    });
    await page.goto('/roadmaps', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText(/Archivio Roadmaps/i);

    await page.getByTestId('lang-switch-en').click();
    await page.waitForURL('**/en/roadmaps');
    await expect(page.locator('h1')).toContainText(/Roadmaps Archive/i);
  });

  test('manual generator works and Ollama is hidden behind Advanced options', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsIntroPlayed = true;
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsTourPlayed = true;
    });
    await page.goto('/ai', { waitUntil: 'domcontentloaded' });
    await page
      .locator('[data-testid="roadmap-generator"][data-hydrated="true"]')
      .waitFor({ state: 'attached', timeout: 15_000 });

    // Ollama hidden by default under Advanced options
    await expect(page.getByTestId('tab-ollama')).toHaveCount(0);
    await page.getByTestId('toggle-advanced-options').click();
    await expect(page.getByTestId('tab-ollama')).toBeVisible();

    await page.getByTestId('tab-manual').click();
    const titleInput = page.getByTestId('manual-title-input');
    await titleInput.fill('Playwright Custom Track');

    // Guest clicking "Salva in Le Mie Mappe" or "Salva in Cloud" opens AuthModal cleanly
    await page.getByTestId('gen-save-btn').click();
    const authModal = page.getByTestId('auth-modal');
    await expect(authModal).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Escape');
    await expect(authModal).toHaveCount(0);

    await page.getByTestId('gen-cloud-save-btn').click();
    await expect(authModal).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('auth-tab-signup').click();
    await expect(page.locator('#auth-display-name')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(authModal).toHaveCount(0);

    // Guest visiting /my-roadmap sees the locked auth gate instead of local list
    await page.goto('/my-roadmap', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('my-maps-auth-gate')).toBeVisible({
      timeout: 15_000,
    });
  });

  test('/search-index.json is ultra-compact under 18 KB', async ({ request }) => {
    const res = await request.get('/search-index.json');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(Buffer.byteLength(body, 'utf8')).toBeLessThan(18 * 1024);
    const json = JSON.parse(body);
    expect(json.length).toBe(44);
  });

  test('POST /api/generate-roadmap returns 400 on empty topic', async ({
    request,
  }) => {
    const res = await request.post('/api/generate-roadmap', {
      data: { topic: '   ', level: 'beginner', lang: 'it' },
    });
    expect(res.status()).toBe(400);
  });

  test('bookmark toggle saves to localStorage without navigating and appears in /my-roadmap', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsIntroPlayed = true;
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsTourPlayed = true;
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
    await page.goto('/best-practices', { waitUntil: 'domcontentloaded' });
    const favBtn = page.locator('button[data-is-favorite]').first();
    await expect(favBtn).toBeVisible({ timeout: 15_000 });
    await favBtn.click();
    expect(page.url()).toContain('/best-practices');
    await expect(favBtn).toHaveAttribute('data-is-favorite', 'true');
    const savedInStorage = await page.evaluate(() =>
      Object.keys(localStorage).some(
        (k) => k.startsWith('best-practice-') && k.endsWith('-favorite') && localStorage.getItem(k) === '1',
      ),
    );
    expect(savedInStorage).toBe(true);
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
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsIntroPlayed = true;
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsTourPlayed = true;
    });

    for (const route of ['/', '/roadmaps', '/best-practices', '/ai', '/about', '/maturita', '/privacy-policy', '/cookie-policy']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `Horizontal overflow on ${route} at 390px`).toBeLessThanOrEqual(1);
    }

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const toggle = page.locator('#nav-mobile-toggle');
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    // Navigate freely through mobile drawer -> drawer closes automatically on swap
    await page.locator('#nav-mobile-drawer a', { hasText: 'Roadmaps' }).click();
    await page.waitForURL('**/roadmaps');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    // Also test mobile Auth modal via drawer button at 390x844 (both Sign In and Sign Up fit inside viewport)
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.getByTestId('nav-mobile-auth-btn').click();
    await expect(page.getByTestId('auth-modal')).toBeVisible({ timeout: 10_000 });
    for (const tabId of ['auth-tab-signin', 'auth-tab-signup']) {
      await page.getByTestId(tabId).click();
      const mobileFit = await page.evaluate(() => {
        const modal = document.querySelector('[data-testid="auth-modal"]')?.getBoundingClientRect();
        const btn = document.querySelector('[data-testid="auth-submit-btn"]')?.getBoundingClientRect();
        return {
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          modalFits: Boolean(modal && modal.top >= 0 && modal.bottom <= window.innerHeight + 1),
          submitVisible: Boolean(btn && btn.top >= 0 && btn.bottom <= window.innerHeight + 1),
        };
      });
      expect(mobileFit.overflowX).toBeLessThanOrEqual(1);
      expect(mobileFit.modalFits).toBe(true);
      expect(mobileFit.submitVisible).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('auth-modal')).toHaveCount(0);

    // Also test Escape close on mobile drawer
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    // GDPR Level 1 Clean Default: no intrusive banner auto-open on arrival
    await expect(page.getByTestId('cookie-preferences-dialog')).toHaveCount(0);

    await page.goto('/maturita', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-hydrated="true"]').waitFor({ state: 'attached', timeout: 15_000 });
    await expect(page.locator('.react-flow')).toHaveCount(0);

    // Split-Screen Modal stacks vertically cleanly on mobile 390px
    await page.goto('/sistemi-e-reti?topic=osi-7-layers', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('roadmap-node-modal')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('modal-diagram-pane')).toBeVisible({ timeout: 15_000 });
    const mobileStack = await page.evaluate(() => {
      const m = document.querySelector('[data-testid="roadmap-node-modal"]')!;
      const left = m.firstElementChild!.getBoundingClientRect();
      const diag = document.querySelector('[data-testid="modal-diagram-pane"]')!.getBoundingClientRect();
      return { leftTop: left.top, diagTop: diag.top, overflow: document.documentElement.scrollWidth - window.innerWidth };
    });
    expect(mobileStack.diagTop).toBeGreaterThan(mobileStack.leftTop + 40);
    expect(mobileStack.overflow).toBeLessThanOrEqual(1);

    expect(errors, `Mobile console/page errors: ${errors.join('\n')}`).toEqual([]);
  });

  test('guided tour launches after intro on fresh visit, works via ? trigger on Home and Map, and hero micro-effects settle cleanly', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Fresh visit on / -> Preloader plays with zero overlap against Tour -> click intro -> Step 1/5 opens
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const preloader = page.locator('[role="presentation"]').first();
    await expect(preloader).toBeVisible({ timeout: 10_000 });
    const popover = page.locator('.driver-popover.dev-roadmaps-tour-popover');
    await expect(popover).toHaveCount(0);
    await preloader.click();
    await expect(popover).toBeVisible({ timeout: 10_000 });

    const zIndex = await popover.evaluate((el) => Number(getComputedStyle(el).zIndex));
    expect(zIndex).toBeGreaterThan(250);
    expect(zIndex).toBeLessThan(350);

    // Step 1/5 centered welcome (no Prev btn, "Inizia →", discrete "Non mostrare più")
    await expect(popover.locator('.driver-popover-progress-text')).toHaveText('1 / 5');
    await expect(popover.locator('.driver-popover-title')).toHaveText('Benvenuto su Dev.Roadmaps!');
    await expect(popover.locator('.driver-popover-prev-btn')).toBeHidden();
    await expect(popover.locator('.driver-popover-next-btn')).toHaveText('Inizia →');
    await expect(page.getByTestId('tour-dont-show-again')).toBeVisible();
    await page.waitForTimeout(400);
    await page.keyboard.press('ArrowRight');
    await expect(popover.locator('.driver-popover-progress-text')).toHaveText('2 / 5');
    await expect(popover.locator('.driver-popover-next-btn')).toHaveText('Avanti →');
    await expect(popover.locator('.driver-popover-description')).toContainText('21 percorsi personali');
    await page.keyboard.press('Escape');
    await expect(popover).toHaveCount(0);

    // 2. Hard reload (F5 / Ctrl+F5): Intro MUST replay (no overlap), then Tour 1/5 opens again!
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(preloader).toBeVisible({ timeout: 10_000 });
    await expect(popover).toHaveCount(0);
    await preloader.click();
    await expect(popover).toBeVisible({ timeout: 10_000 });
    await expect(popover.locator('.driver-popover-progress-text')).toHaveText('1 / 5');

    // 3. Click "Non mostrare più" -> reload -> Tour stays muted, manual ? still opens 1/5
    await page.getByTestId('tour-dont-show-again').click();
    await expect(popover).toHaveCount(0);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(preloader).toBeVisible({ timeout: 10_000 });
    await preloader.click();
    await expect(preloader).toHaveCount(0, { timeout: 5_000 });
    await page.waitForTimeout(900);
    await expect(popover).toHaveCount(0);

    // Hero dot-grid + Liquid Aurora title + light-sweep + exact stats 33 / 21 / 12 / 11
    await expect(page.locator('#hero-dot-grid')).toHaveCount(1);
    await expect(page.locator('#hero-title-heading')).toHaveClass(/hero-title-aurora/);
    await expect(page.locator('.hero-title-sweep')).toHaveCount(1);
    await expect
      .poll(async () => await page.getByTestId('hero-stat-value').allInnerTexts(), {
        timeout: 5_000,
      })
      .toEqual(['33', '21', '12', '11']);

    // Manual restart from navbar ? button works even when muted
    await page.getByTestId('nav-tour-btn').click();
    await expect(popover).toBeVisible({ timeout: 5_000 });
    await expect(popover.locator('.driver-popover-progress-text')).toHaveText('1 / 5');
    await page.keyboard.press('Escape');
    await expect(popover).toHaveCount(0);

    // 4. Verify removed public credits do not exist in IT/EN Home or About pages
    for (const route of ['/', '/en', '/about', '/en/about']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const bodyText = await page.evaluate(() => document.body.innerText);
      expect(bodyText, `Found roadmap.sh on ${route}`).not.toMatch(/roadmap\.sh/i);
      expect(bodyText, `Found Realizzato con on ${route}`).not.toMatch(/Realizzato con|Built with/i);
      expect(bodyText, `Found Astro 5 pill on ${route}`).not.toMatch(/Astro 5|Tailwind v4/i);
    }

    // Navigate to /come-iniziare-un-progetto (new #1 personal roadmap: 4 phases, 3 Phase-1 regions, explicit tip + diagram)
    await page.goto('/come-iniziare-un-progetto', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-hydrated="true"]').waitFor({ state: 'attached', timeout: 15_000 });
    await expect(page.locator('.react-flow__node-region')).toHaveCount(3);
    await expect(page.getByTestId('phase-tab-3')).toBeVisible();
    await page.getByTestId('roadmap-node-definire-mvp').click();
    const modal = page.getByTestId('roadmap-node-modal');
    await expect(modal).toBeVisible();
    await expect(page.getByTestId('drawer-personal-tip')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByTestId('roadmap-node-problema-reale-vs-idea-vaga').click();
    await expect(modal).toBeVisible();
    await expect(page.getByTestId('drawer-personal-tip')).toHaveCount(0);
    await page.keyboard.press('Escape');

    // Verify all 8 new personal roadmaps load in /roadmaps under Percorsi Personali
    await page.goto('/roadmaps', { waitUntil: 'domcontentloaded' });
    for (const slug of [
      'ai-e-utilizzo-pratico',
      'sistemi-e-reti',
      'tpsit',
      'gpoi',
      'formati-dati-e-markup',
      'gerarchia-linguaggi',
      'anatomia-progetto-moderno',
      'npm-playwright-e2e',
    ]) {
      await expect(page.locator(`a[href="/${slug}"]`).first()).toBeVisible();
    }

    // Verify all 11 Best Practices render on /best-practices with zero-padded Standard · 10 / 11
    await page.goto('/best-practices', { waitUntil: 'domcontentloaded' });
    for (const bpSlug of [
      'git-workflow',
      'clean-code-architettura',
      'docker-produzione',
      'database-sql-design',
      'ai-agent-workflow',
      'programmazione-moderna-vs-tradizionale',
    ]) {
      await expect(page.locator(`a[href="/best-practices/${bpSlug}"]`).first()).toBeVisible();
    }
    await expect(page.locator('body')).toContainText('Standard · 10');
    await expect(page.locator('body')).toContainText('Standard · 11');
    await expect(page.locator('body')).not.toContainText('Standard · 010');

    // Navigate to /maturita with unseen map tour -> discrete bottom-right pillola appears & dismisses cleanly
    await page.goto('/maturita', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-hydrated="true"]').waitFor({ state: 'attached', timeout: 15_000 });
    const pill = page.getByTestId('tour-prompt-pill');
    await expect(pill).toBeVisible({ timeout: 8_000 });
    await page.getByTestId('tour-pill-dismiss').click();
    await expect(pill).toHaveCount(0);

    // Manual restart via ? button on map launches 3-step Map tour
    await page.getByTestId('nav-tour-btn').click();
    await expect(popover).toBeVisible({ timeout: 5_000 });
    await expect(popover.locator('.driver-popover-progress-text')).toHaveText('1 / 3');
    await page.keyboard.press('Escape');
    await expect(popover).toHaveCount(0);
  });

  test('AuthModal fits desktop 1366x768 and mobile 390x844 cleanly with Eye/EyeOff toggle and EU Privacy Policy', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsIntroPlayed = true;
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsTourPlayed = true;
    });

    // Desktop 1366x768: Sign In & Sign Up fit completely with zero inner scroll & clipped rounded top bar
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('nav-auth-btn').click();
    await expect(page.getByTestId('auth-modal')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('auth-modal')).not.toContainText(/Account Unificato|Unified Account/i);
    await expect(page.getByTestId('auth-oauth-google')).toBeVisible();
    await expect(page.getByTestId('auth-oauth-github')).toBeVisible();

    await expect(page.locator('#auth-password')).toHaveAttribute('type', 'password');
    await page.getByTestId('auth-toggle-password').click();
    await expect(page.locator('#auth-password')).toHaveAttribute('type', 'text');
    await page.getByTestId('auth-toggle-password').click();
    await expect(page.locator('#auth-password')).toHaveAttribute('type', 'password');

    for (const tabId of ['auth-tab-signin', 'auth-tab-signup']) {
      await page.getByTestId(tabId).click();
      const desktopFit = await page.evaluate(() => {
        const modal = document.querySelector('[data-testid="auth-modal"]') as HTMLElement | null;
        const inner = modal?.lastElementChild as HTMLElement | null;
        const mRect = modal?.getBoundingClientRect();
        const btn = document.querySelector('[data-testid="auth-submit-btn"]')?.getBoundingClientRect();
        return {
          overflowHidden: modal ? getComputedStyle(modal).overflow === 'hidden' : false,
          noInnerScroll: inner ? inner.scrollHeight <= inner.clientHeight + 2 : false,
          modalFits: Boolean(mRect && mRect.top >= 0 && mRect.bottom <= window.innerHeight + 1),
          submitVisible: Boolean(btn && btn.top >= 0 && btn.bottom <= window.innerHeight + 1),
        };
      });
      expect(desktopFit).toEqual({
        overflowHidden: true,
        noInnerScroll: true,
        modalFits: true,
        submitVisible: true,
      });
    }
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('auth-modal')).toHaveCount(0);

    // Mobile 390x844: drawer button opens AuthModal cleanly and both Sign In & Sign Up submit buttons stay in viewport
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('#nav-mobile-toggle').click();
    await page.getByTestId('nav-mobile-auth-btn').click();
    await expect(page.getByTestId('auth-modal')).toBeVisible({ timeout: 10_000 });

    for (const tabId of ['auth-tab-signin', 'auth-tab-signup']) {
      await page.getByTestId(tabId).click();
      const mobileFit = await page.evaluate(() => {
        const modal = document.querySelector('[data-testid="auth-modal"]')?.getBoundingClientRect();
        const btn = document.querySelector('[data-testid="auth-submit-btn"]')?.getBoundingClientRect();
        return {
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          modalFits: Boolean(modal && modal.top >= 0 && modal.bottom <= window.innerHeight + 1),
          submitVisible: Boolean(btn && btn.top >= 0 && btn.bottom <= window.innerHeight + 1),
        };
      });
      expect(mobileFit.overflowX).toBeLessThanOrEqual(1);
      expect(mobileFit.modalFits).toBe(true);
      expect(mobileFit.submitVisible).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('auth-modal')).toHaveCount(0);

    // Privacy Policy mentions Supabase EU Frankfurt (eu-central-1) and Google/GitHub OAuth in IT & EN
    for (const route of ['/privacy-policy', '/en/privacy-policy']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText(/Supabase/i);
      await expect(page.locator('body')).toContainText(/eu-central-1/i);
      await expect(page.locator('body')).toContainText(/OAuth/i);
      await expect(page.locator('body')).toContainText(/Google (or|o) GitHub/i);
    }

    // Enriched multi-paragraph node detail modal renders cleanly on desktop 1366x768 & mobile 390x844
    for (const vp of [
      { width: 1366, height: 768 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto('/backend?topic=http-protocol', { waitUntil: 'domcontentloaded' });
      const nodeModal = page.getByTestId('roadmap-node-modal');
      await expect(nodeModal).toBeVisible({ timeout: 15_000 });
      const bodyEl = page.getByTestId('modal-node-body');
      await expect(bodyEl).toBeVisible({ timeout: 15_000 });
      await expect
        .poll(async () => await bodyEl.locator('p').count(), { timeout: 10_000 })
        .toBeGreaterThanOrEqual(2);
      const readability = await page.evaluate(() => {
        const body = document.querySelector('[data-testid="modal-node-body"]') as HTMLElement | null;
        const text = (body?.innerText || '').trim();
        return {
          len: text.length,
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      expect(readability.len).toBeGreaterThanOrEqual(180);
      expect(readability.overflowX).toBeLessThanOrEqual(1);
    }
  });

  test('new 2 Roadmaps + 2 Best Practices render IT/EN, Mermaid diagrams, and 0px overflow on desktop 1366x768 & mobile 390x844', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !/compute-pressure/i.test(msg.text())) {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.addInitScript(() => {
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsIntroPlayed = true;
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsTourPlayed = true;
    });

    const entries = [
      {
        itPath: '/anatomia-progetto-moderno',
        enPath: '/en/anatomia-progetto-moderno',
        itTitle: 'Anatomia di un Progetto Moderno',
        enTitle: 'Modern Project Anatomy',
        diagramTopic: 'ops-dist-build',
      },
      {
        itPath: '/npm-playwright-e2e',
        enPath: '/en/npm-playwright-e2e',
        itTitle: 'NPM CLI & Playwright E2E Testing',
        enTitle: 'NPM CLI & Playwright E2E Testing',
        diagramTopic: 'pw-github-actions',
      },
      {
        itPath: '/best-practices/ai-agent-workflow',
        enPath: '/en/best-practices/ai-agent-workflow',
        itTitle: 'AI Agent Workflow (Paperclip & Specs)',
        enTitle: 'AI Agent Workflow (Paperclip & Specs)',
        diagramTopic: 'aiw-build-review-push',
      },
      {
        itPath: '/best-practices/programmazione-moderna-vs-tradizionale',
        enPath: '/en/best-practices/programmazione-moderna-vs-tradizionale',
        itTitle: 'Programmazione Moderna vs Tradizionale',
        enTitle: 'Modern vs Traditional Development',
        diagramTopic: 'mvt-flows-comparison',
      },
    ];

    for (const entry of entries) {
      // Desktop 1366x768: IT page + Mermaid split-screen auto-fit + switch to EN
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.goto(`${entry.itPath}?topic=${entry.diagramTopic}`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.locator('h1')).toContainText(entry.itTitle);
      const desktopOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(desktopOverflow, `Desktop overflow on ${entry.itPath}`).toBeLessThanOrEqual(1);

      const modal = page.getByTestId('roadmap-node-modal');
      await expect(modal).toBeVisible({ timeout: 15_000 });
      await expect(modal).toHaveAttribute('data-layout', 'split');
      await expect(page.getByTestId('mermaid-viewport').locator('svg')).toBeVisible({
        timeout: 15_000,
      });
      await expect
        .poll(
          async () =>
            await page.evaluate(() => {
              const vp = document.querySelector('[data-testid="mermaid-viewport"]')?.getBoundingClientRect();
              const svg = document.querySelector('[data-testid="mermaid-viewport"] svg')?.getBoundingClientRect();
              if (!vp || !svg || svg.width <= 0 || svg.height <= 0) return null;
              return {
                fitsWidth: svg.width <= vp.width + 6,
                fitsHeight: svg.height <= vp.height + 6,
              };
            }),
          { timeout: 10_000 },
        )
        .toEqual({ fitsWidth: true, fitsHeight: true });

      await page.keyboard.press('Escape');
      await page.getByTestId('lang-switch-en').click();
      await page.waitForURL(`**${entry.enPath}*`);
      await expect(page.locator('h1')).toContainText(entry.enTitle);

      // Mobile 390x844: 0px overflow + modal with diagram renders cleanly
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${entry.itPath}?topic=${entry.diagramTopic}`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.getByTestId('roadmap-node-modal')).toBeVisible({ timeout: 15_000 });
      await expect(page.getByTestId('mermaid-viewport').locator('svg')).toBeVisible({
        timeout: 15_000,
      });
      const mobileOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(mobileOverflow, `Mobile overflow on ${entry.itPath}`).toBeLessThanOrEqual(1);
    }

    expect(errors, `Errors on new entries: ${errors.join('\n')}`).toEqual([]);
  });

  test('smart initial readable zoom, working Fit/Start buttons, and My Maps auth gate on desktop 1366x768 & mobile 390x844', async ({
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

    await page.addInitScript(() => {
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsIntroPlayed = true;
      (window as Window & { __devRoadmapsIntroPlayed?: boolean; __devRoadmapsTourPlayed?: boolean }).__devRoadmapsTourPlayed = true;
    });

    const readFlowZoom = async () =>
      page.evaluate(() => {
        const vp = document.querySelector('.react-flow__viewport') as HTMLElement | null;
        if (!vp) return null;
        const t = vp.style.transform || getComputedStyle(vp).transform;
        const scaleMatch = t.match(/scale\(([0-9.eE+-]+)\)/);
        if (scaleMatch) return parseFloat(scaleMatch[1]);
        const matrixMatch = t.match(/matrix\(([0-9.eE+-]+),/);
        if (matrixMatch) return parseFloat(matrixMatch[1]);
        return null;
      });

    // 1. Desktop 1366x768 — Large roadmap (/fondamenti-programmazione, 12 modules / 89 topics)
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/fondamenti-programmazione', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-hydrated="true"]').waitFor({ state: 'attached', timeout: 15_000 });
    await expect(page.locator('.react-flow__viewport')).toBeVisible({ timeout: 15_000 });

    // Initial zoom must be comfortably readable (>= 0.75), NOT crushed to 0.2
    await expect.poll(readFlowZoom, { timeout: 10_000 }).toBeGreaterThanOrEqual(0.75);
    const desktopInitialZoom = (await readFlowZoom())!;

    // Switch to Full Map (12 modules) -> still opens at readable zoom >= 0.75
    await page.getByTestId('phase-tab-all').click();
    await expect.poll(readFlowZoom, { timeout: 10_000 }).toBeGreaterThanOrEqual(0.75);

    // Click "Adatta" (Fit) -> zoom concretely changes downward to fit all 12 modules
    await page.getByTestId('map-fit-btn').click();
    await expect
      .poll(async () => {
        const z = await readFlowZoom();
        return z !== null && Math.abs(z - desktopInitialZoom) > 0.15 && z < 0.65;
      }, { timeout: 10_000 })
      .toBe(true);

    // Click "Inizio" (Reset Start) -> returns to readable zoom >= 0.75
    await page.getByTestId('map-reset-start-btn').click();
    await expect.poll(readFlowZoom, { timeout: 10_000 }).toBeGreaterThanOrEqual(0.75);

    // 2. Mobile 390x844 — Large roadmap map view starts at readable zoom >= 0.55 & Fit works
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/fondamenti-programmazione', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-hydrated="true"]').waitFor({ state: 'attached', timeout: 15_000 });
    await page.getByTestId('view-mode-graph').click();
    await expect(page.locator('.react-flow__viewport')).toBeVisible({ timeout: 15_000 });

    await expect.poll(readFlowZoom, { timeout: 10_000 }).toBeGreaterThanOrEqual(0.55);
    const mobileInitialZoom = (await readFlowZoom())!;

    await page.getByTestId('map-fit-btn').click();
    await expect
      .poll(async () => {
        const z = await readFlowZoom();
        return z !== null && Math.abs(z - mobileInitialZoom) > 0.12 && z < mobileInitialZoom;
      }, { timeout: 10_000 })
      .toBe(true);
    const mobileMapOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(mobileMapOverflow).toBeLessThanOrEqual(1);

    // 3. Guest My Maps Gate on Desktop 1366x768 (lock icon + locked gate + CTA opens AuthModal + Home quick create protected)
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/my-roadmap', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('nav-my-maps-lock')).toBeVisible();
    await expect(page.getByTestId('my-maps-auth-gate')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('my-maps-unlocked')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('dev_roadmaps_state');
    const desktopGateOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(desktopGateOverflow).toBeLessThanOrEqual(1);

    await page.getByTestId('my-maps-auth-cta').click();
    await expect(page.getByTestId('auth-modal')).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('auth-modal')).toHaveCount(0);

    // Quick-create CTA on Home (+ Crea la tua Roadmap) opens AuthModal for guests
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('featured-create-roadmap-btn').first().click();
    await expect(page.getByTestId('auth-modal')).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Escape');

    // 4. Guest My Maps Gate on Mobile 390x844 (mobile drawer lock + gate + CTA opens AuthModal + 0px overflow)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/en/my-roadmap', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('my-maps-auth-gate')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('body')).not.toContainText('dev_roadmaps_state');
    const mobileGateOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(mobileGateOverflow).toBeLessThanOrEqual(1);

    await page.locator('#nav-mobile-toggle').click();
    await expect(page.getByTestId('nav-mobile-my-maps-lock')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.getByTestId('my-maps-auth-cta').click();
    await expect(page.getByTestId('auth-modal')).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Escape');

    expect(errors, `Errors in smart zoom / My Maps gate test: ${errors.join('\n')}`).toEqual([]);
  });
});
