import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { CATALOG, type CatalogEntry } from './catalog';
import { callGeminiJson, loadEnvFile } from './lib/gemini-rate-limit';
import { slugifyId } from './lib/personal-parser';
import {
  RoadmapContentMapSchema,
  RoadmapFrontmatterV2Schema,
  RoadmapTreeSchema,
  type RoadmapContentMap,
  type RoadmapSection,
  type TopicLink,
} from '../src/lib/roadmap-schema';

loadEnvFile();

const OUT_ROOT = path.resolve(process.cwd(), 'src/data/roadmaps');
const CATALOG_SLUGS = new Set(CATALOG.map((c) => c.slug));

const CommunityAiSchema = z.object({
  descriptionIt: z.string().min(1),
  descriptionEn: z.string().min(1),
  sections: z
    .array(
      z.object({
        id: z.string().min(1),
        titleIt: z.string().min(1),
        titleEn: z.string().min(1),
        topics: z
          .array(
            z.object({
              id: z.string().min(1),
              titleIt: z.string().min(1),
              titleEn: z.string().min(1),
              optional: z.boolean().optional(),
              bodyIt: z.string().min(1),
              bodyEn: z.string().min(1),
              wikiTopic: z.string().optional(),
              soTag: z.string().optional(),
              docUrl: z.string().optional(),
              docTitle: z.string().optional(),
              children: z
                .array(
                  z.object({
                    id: z.string().min(1),
                    titleIt: z.string().min(1),
                    titleEn: z.string().min(1),
                    optional: z.boolean().optional(),
                  }),
                )
                .optional(),
            }),
          )
          .min(2),
      }),
    )
    .min(4),
  faqs: z
    .array(
      z.object({
        qIt: z.string().min(1),
        qEn: z.string().min(1),
        aIt: z.string().min(1),
        aEn: z.string().min(1),
      }),
    )
    .min(1),
});

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 4500,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const wikiCache = new Map<string, { title: string; url: string; extract?: string } | null>();
async function lookupWikipedia(
  topic: string,
): Promise<{ title: string; url: string; extract?: string } | null> {
  const clean = topic.trim();
  if (!clean) return null;
  if (wikiCache.has(clean)) return wikiCache.get(clean) ?? null;

  for (const lang of ['it', 'en'] as const) {
    try {
      const slug = clean.replace(/\s+/g, '_');
      const res = await fetchWithTimeout(
        `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(slug)}`,
        {
          headers: {
            'User-Agent': 'nexus-roadmaps/1.0 (https://my-dev-roadmap.vercel.app)',
            Accept: 'application/json',
          },
        },
      );
      if (!res.ok) continue;
      const data = (await res.json()) as any;
      if (data?.type === 'disambiguation') continue;
      const pageUrl = data?.content_urls?.desktop?.page;
      if (pageUrl && typeof pageUrl === 'string') {
        const result = {
          title: `Wikipedia (${lang.toUpperCase()}): ${data.title || clean}`,
          url: pageUrl,
          extract: typeof data.extract === 'string' ? data.extract : undefined,
        };
        wikiCache.set(clean, result);
        return result;
      }
    } catch {
      // try next lang
    }
  }

  wikiCache.set(clean, null);
  return null;
}

const soCache = new Map<string, TopicLink[]>();
let seBackoffUntil = 0;

async function lookupStackOverflow(rawTag: string): Promise<TopicLink[]> {
  const tag = rawTag
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9.+#-]+/g, '-');
  if (!tag || tag.length < 2) return [];
  if (soCache.has(tag)) return soCache.get(tag) ?? [];
  if (Date.now() < seBackoffUntil) return [];

  const links: TopicLink[] = [];
  try {
    const infoRes = await fetchWithTimeout(
      `https://api.stackexchange.com/2.3/tags/${encodeURIComponent(tag)}/info?site=stackoverflow`,
    );
    if (infoRes.status === 429 || infoRes.status === 400) {
      seBackoffUntil = Date.now() + 60_000;
      return [];
    }
    if (!infoRes.ok) {
      soCache.set(tag, []);
      return [];
    }
    const infoJson = (await infoRes.json()) as any;
    if (infoJson?.backoff) {
      seBackoffUntil = Date.now() + Number(infoJson.backoff) * 1000;
    }
    if (Array.isArray(infoJson?.items) && infoJson.items.length > 0) {
      links.push({
        title: `Stack Overflow [${tag}]`,
        url: `https://stackoverflow.com/questions/tagged/${encodeURIComponent(tag)}`,
        kind: 'forum',
      });

      if (Date.now() >= seBackoffUntil) {
        const qRes = await fetchWithTimeout(
          `https://api.stackexchange.com/2.3/questions?order=desc&sort=votes&tagged=${encodeURIComponent(tag)}&pagesize=1&site=stackoverflow`,
        );
        if (qRes.ok) {
          const qJson = (await qRes.json()) as any;
          if (qJson?.backoff) {
            seBackoffUntil = Date.now() + Number(qJson.backoff) * 1000;
          }
          const topQ = qJson?.items?.[0];
          if (topQ?.link && topQ?.title) {
            links.push({
              title: String(topQ.title)
                .replace(/&#39;/g, "'")
                .replace(/&quot;/g, '"')
                .replace(/&amp;/g, '&')
                .slice(0, 90),
              url: String(topQ.link),
              kind: 'forum',
            });
          }
        }
      }
    }
  } catch {
    // ignore network failure
  }

  soCache.set(tag, links);
  return links;
}

const urlCheckCache = new Map<string, boolean>();
async function verifyDocUrl(rawUrl?: string): Promise<string | null> {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  if (/roadmap\.sh/i.test(trimmed)) return null;
  if (urlCheckCache.has(trimmed)) return urlCheckCache.get(trimmed) ? trimmed : null;

  try {
    let res = await fetchWithTimeout(trimmed, { method: 'HEAD', redirect: 'follow' }, 3500);
    if (res.status === 405 || res.status === 403) {
      res = await fetchWithTimeout(trimmed, { method: 'GET', redirect: 'follow' }, 3500);
    }
    const ok = res.status >= 200 && res.status < 400;
    urlCheckCache.set(trimmed, ok);
    return ok ? trimmed : null;
  } catch {
    urlCheckCache.set(trimmed, false);
    return null;
  }
}

function isAlreadyValidV2(slug: string): boolean {
  const dir = path.join(OUT_ROOT, slug);
  const mdPath = path.join(dir, `${slug}.md`);
  const treePath = path.join(dir, `${slug}.json`);
  const contentPath = path.join(dir, 'content.json');
  if (!fs.existsSync(mdPath) || !fs.existsSync(treePath) || !fs.existsSync(contentPath)) {
    return false;
  }
  try {
    const fm = matter(fs.readFileSync(mdPath, 'utf8')).data;
    const tree = JSON.parse(fs.readFileSync(treePath, 'utf8'));
    const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));
    return (
      RoadmapFrontmatterV2Schema.safeParse(fm).success &&
      RoadmapTreeSchema.safeParse(tree).success &&
      RoadmapContentMapSchema.safeParse(content).success
    );
  } catch {
    return false;
  }
}

function serializeFrontmatterMd(
  fm: z.infer<typeof RoadmapFrontmatterV2Schema>,
): string {
  const esc = (s: string) => JSON.stringify(s);
  const lines: string[] = [
    '---',
    'title:',
    `  it: ${esc(fm.title.it)}`,
    `  en: ${esc(fm.title.en)}`,
    'brief:',
    `  it: ${esc(fm.brief.it)}`,
    `  en: ${esc(fm.brief.en)}`,
    'description:',
    `  it: ${esc(fm.description.it)}`,
    `  en: ${esc(fm.description.en)}`,
    `group: ${esc(fm.group)}`,
    `otherGroups: ${JSON.stringify(fm.otherGroups ?? [])}`,
    `type: ${esc(fm.type)}`,
    `order: ${fm.order}`,
    `source: ${esc(fm.source)}`,
    `isNew: ${Boolean(fm.isNew)}`,
    `related: ${JSON.stringify(fm.related ?? [])}`,
    'faqs:',
  ];

  for (const faq of fm.faqs ?? []) {
    lines.push('  - q:');
    lines.push(`      it: ${esc(faq.q.it)}`);
    lines.push(`      en: ${esc(faq.q.en)}`);
    lines.push('    a:');
    lines.push(`      it: ${esc(faq.a.it)}`);
    lines.push(`      en: ${esc(faq.a.en)}`);
  }

  lines.push('---', '');
  return lines.join('\n');
}

async function generateCommunityRoadmap(
  ai: GoogleGenAI,
  entry: CatalogEntry,
): Promise<void> {
  const prompt = `Sei un Senior Software Architect e formatore tecnico bilingue (Italiano e Inglese).
Crea una roadmap originale e completa per "${entry.titleEn}" (in italiano "${entry.titleIt}", categoria "${entry.group}", tipo "${entry.type}").

Requisiti rigorosi:
1. Struttura da 5 a 6 sezioni logiche in ordine progressivo (dalle basi fino a produzione/architettura).
2. Ogni sezione deve contenere da 3 a 4 topic chiari (16-22 topic totali); alcuni topic possono avere 1-2 sotto-argomenti ("children") e "optional": true dove appropriato.
3. Spiegazioni ("bodyIt" e "bodyEn"): 2-3 frasi concrete, comprensibili ma non prolisse ("non troppo esaustiva ma si deve far capire"). Usa SEMPRE l'ortografia italiana con accenti veri (è, perché, qualità, più, entità).
4. Per ogni topic suggerisci:
   - "wikiTopic": voce Wikipedia probabile (es. "HTTP", "Docker (software)", "REST")
   - "soTag": un tag Stack Overflow valido in lowercase (es. "docker", "reactjs", "postgresql")
   - "docUrl" e "docTitle": URL reale di documentazione ufficiale (MAI roadmap.sh).
5. Genera 2-3 FAQ utili in italiano e inglese.`;

  const responseSchema = {
    type: 'object',
    properties: {
      descriptionIt: { type: 'string' },
      descriptionEn: { type: 'string' },
      sections: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            titleIt: { type: 'string' },
            titleEn: { type: 'string' },
            topics: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  titleIt: { type: 'string' },
                  titleEn: { type: 'string' },
                  optional: { type: 'boolean' },
                  bodyIt: { type: 'string' },
                  bodyEn: { type: 'string' },
                  wikiTopic: { type: 'string' },
                  soTag: { type: 'string' },
                  docUrl: { type: 'string' },
                  docTitle: { type: 'string' },
                  children: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        titleIt: { type: 'string' },
                        titleEn: { type: 'string' },
                        optional: { type: 'boolean' },
                      },
                      required: ['id', 'titleIt', 'titleEn'],
                    },
                  },
                },
                required: ['id', 'titleIt', 'titleEn', 'bodyIt', 'bodyEn'],
              },
            },
          },
          required: ['id', 'titleIt', 'titleEn', 'topics'],
        },
      },
      faqs: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            qIt: { type: 'string' },
            qEn: { type: 'string' },
            aIt: { type: 'string' },
            aEn: { type: 'string' },
          },
          required: ['qIt', 'qEn', 'aIt', 'aEn'],
        },
      },
    },
    required: ['descriptionIt', 'descriptionEn', 'sections', 'faqs'],
  };

  const rawText = await callGeminiJson({
    ai,
    prompt,
    schema: responseSchema,
    label: entry.slug,
  });

  const aiData = CommunityAiSchema.parse(JSON.parse(rawText));

  const usedTopicIds = new Set<string>();
  const uniqueId = (base: string) => {
    let id = slugifyId(base);
    while (usedTopicIds.has(id)) id += '-x';
    usedTopicIds.add(id);
    return id;
  };

  const sections: RoadmapSection[] = [];
  const content: RoadmapContentMap = {};

  for (const sec of aiData.sections) {
    const topics = [];
    for (const top of sec.topics) {
      const tid = uniqueId(top.id || top.titleEn);
      const children = (top.children ?? []).map((ch) => ({
        id: uniqueId(`${tid}-${ch.id || ch.titleEn}`),
        title: { it: ch.titleIt, en: ch.titleEn },
        ...(ch.optional ? { optional: true } : {}),
      }));

      topics.push({
        id: tid,
        title: { it: top.titleIt, en: top.titleEn },
        ...(top.optional ? { optional: true } : {}),
        children,
      });

      // Enrich links (Wikipedia + StackOverflow + verified doc)
      const links: TopicLink[] = [];
      const [wiki, soLinks, verifiedDoc] = await Promise.all([
        top.wikiTopic ? lookupWikipedia(top.wikiTopic) : Promise.resolve(null),
        top.soTag ? lookupStackOverflow(top.soTag) : Promise.resolve([]),
        verifyDocUrl(top.docUrl),
      ]);

      if (verifiedDoc) {
        links.push({
          title: top.docTitle?.trim() || `${top.titleEn} Docs`,
          url: verifiedDoc,
          kind: 'doc',
        });
      }
      if (wiki) {
        links.push({
          title: wiki.title.slice(0, 90),
          url: wiki.url,
          kind: 'wiki',
        });
      }
      for (const sl of soLinks) {
        if (!links.some((l) => l.url === sl.url)) {
          links.push(sl);
        }
      }

      content[tid] = {
        it: { body: top.bodyIt.trim() },
        en: { body: top.bodyEn.trim() },
        links,
      };
    }

    sections.push({
      id: slugifyId(sec.id || sec.titleEn),
      title: { it: sec.titleIt, en: sec.titleEn },
      topics,
    });
  }

  const related = entry.related.filter((r) => CATALOG_SLUGS.has(r) && r !== entry.slug);

  const frontmatter = RoadmapFrontmatterV2Schema.parse({
    title: { it: entry.titleIt, en: entry.titleEn },
    brief: { it: entry.briefIt, en: entry.briefEn },
    description: {
      it: aiData.descriptionIt.trim(),
      en: aiData.descriptionEn.trim(),
    },
    group: entry.group,
    otherGroups: entry.otherGroups ?? [],
    type: entry.type,
    order: entry.order,
    source: 'community',
    isNew: Boolean(entry.isNew),
    related,
    faqs: aiData.faqs.map((f) => ({
      q: { it: f.qIt, en: f.qEn },
      a: { it: f.aIt, en: f.aEn },
    })),
  });

  const tree = RoadmapTreeSchema.parse({ sections });
  const validatedContent = RoadmapContentMapSchema.parse(content);

  const dir = path.join(OUT_ROOT, entry.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, `${entry.slug}.md`),
    serializeFrontmatterMd(frontmatter),
    'utf8',
  );
  fs.writeFileSync(
    path.join(dir, `${entry.slug}.json`),
    JSON.stringify(tree, null, 2) + '\n',
    'utf8',
  );
  fs.writeFileSync(
    path.join(dir, 'content.json'),
    JSON.stringify(validatedContent, null, 2) + '\n',
    'utf8',
  );
}

async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<void>,
) {
  let idx = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (idx < items.length) {
      const current = items[idx++];
      await fn(current);
    }
  });
  await Promise.all(workers);
}

async function main() {
  const args = process.argv.slice(2);
  const onlyIdx = args.indexOf('--only');
  const onlySlug = onlyIdx !== -1 ? args[onlyIdx + 1] : null;
  const force = args.includes('--force');

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is missing in .env');
  }

  const ai = new GoogleGenAI({ apiKey });
  const targets = CATALOG.filter(
    (c) => c.source === 'community' && (!onlySlug || c.slug === onlySlug),
  );

  console.log(
    `[build-community] Target count: ${targets.length} (force: ${force})`,
  );

  const ok: string[] = [];
  const skipped: string[] = [];
  const failed: Array<{ slug: string; error: string }> = [];

  await runWithConcurrency(targets, 3, async (entry) => {
    if (!force && !onlySlug && isAlreadyValidV2(entry.slug)) {
      skipped.push(entry.slug);
      return;
    }
    try {
      await generateCommunityRoadmap(ai, entry);
      ok.push(entry.slug);
      console.log(`  ✓ ${entry.slug} (${ok.length + skipped.length}/${targets.length})`);
    } catch (err: any) {
      const msg = err?.message || String(err);
      failed.push({ slug: entry.slug, error: msg });
      console.error(`  ✗ ${entry.slug}: ${msg}`);
    }
  });

  console.log(
    `\n[build-community] Done! ok=${ok.length}, skipped=${skipped.length}, failed=${failed.length}`,
  );
  if (failed.length > 0) {
    console.log('Failed slugs:', failed);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
