import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import {
  RoadmapContentMapSchema,
  RoadmapFrontmatterV2Schema,
  RoadmapTreeSchema,
  type RoadmapContentMap,
  type RoadmapSection,
} from '../src/lib/roadmap-schema';
import { slugifyId } from './lib/personal-parser';
import { callGeminiJson, loadEnvFile } from './lib/gemini-rate-limit';

loadEnvFile();

const BP_ROOT = path.resolve(process.cwd(), 'src/data/best-practices');

const BP_META: Record<
  string,
  {
    titleIt: string;
    titleEn: string;
    briefIt: string;
    briefEn: string;
    order: number;
    related: string[];
  }
> = {
  'api-security': {
    titleIt: 'Sicurezza API',
    titleEn: 'API Security',
    briefIt: 'Checklist essenziale per proteggere endpoint REST/GraphQL, autenticazione e rate limiting.',
    briefEn: 'Essential checklist to secure REST/GraphQL endpoints, authentication, and rate limiting.',
    order: 1,
    related: ['api-design', 'cybersecurity'],
  },
  aws: {
    titleIt: 'Best Practice AWS',
    titleEn: 'AWS Best Practices',
    briefIt: 'Linee guida operative per sicurezza IAM, networking, osservabilità e costi su AWS.',
    briefEn: 'Operational guidelines for IAM security, networking, observability, and cost control on AWS.',
    order: 2,
    related: ['aws', 'devops', 'terraform'],
  },
  'backend-performance': {
    titleIt: 'Performance Backend',
    titleEn: 'Backend Performance',
    briefIt: 'Tecniche pratiche di caching, indicizzazione database, I/O asincrono e scalabilità.',
    briefEn: 'Practical techniques for caching, database indexing, async I/O, and scalability.',
    order: 3,
    related: ['backend', 'postgresql-dba', 'redis'],
  },
  'code-review': {
    titleIt: 'Code Review',
    titleEn: 'Code Review',
    briefIt: 'Come condurre e ricevere code review efficaci, costruttive e orientate alla qualità.',
    briefEn: 'How to conduct and receive effective, constructive, quality-focused code reviews.',
    order: 4,
    related: ['code-review', 'git-github', 'qa'],
  },
  'frontend-performance': {
    titleIt: 'Performance Frontend',
    titleEn: 'Frontend Performance',
    briefIt: 'Ottimizzazione di Core Web Vitals, bundle JS, immagini, font e rendering critico.',
    briefEn: 'Optimizing Core Web Vitals, JS bundles, images, fonts, and critical rendering path.',
    order: 5,
    related: ['frontend', 'frontend-avanzato', 'react'],
  },
};

function parseBpTopicFile(raw: string, filename: string): {
  id: string;
  titleEn: string;
  bodyEn: string;
  links: Array<{ title: string; url: string; kind: 'doc' }>;
} {
  const clean = raw.replace(/\r\n/g, '\n');
  const lines = clean.split('\n');
  let titleEn = filename.replace(/\.md$/, '').replace(/-/g, ' ');
  for (const line of lines) {
    const m = line.match(/^#\s+(.+)$/);
    if (m) {
      titleEn = m[1].trim();
      break;
    }
  }

  const links: Array<{ title: string; url: string; kind: 'doc' }> = [];
  const linkMatches = clean.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g);
  for (const m of linkMatches) {
    const url = m[2];
    if (/roadmap\.sh/i.test(url)) continue;
    if (!links.some((l) => l.url === url)) {
      links.push({ title: m[1].slice(0, 80), url, kind: 'doc' });
    }
    if (links.length >= 3) break;
  }

  const paragraphs = clean
    .replace(/^#.*$/gm, '')
    .replace(/^>.*$/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 20 && !p.startsWith('- [') && !p.startsWith('* ['));

  let bodyEn = paragraphs.slice(0, 2).join('\n\n');
  if (bodyEn.length > 560) {
    bodyEn = bodyEn.slice(0, 557).trimEnd() + '...';
  }
  if (!bodyEn) {
    bodyEn = `Best practice guideline: ${titleEn}.`;
  }

  return {
    id: slugifyId(filename.replace(/\.md$/, '')),
    titleEn,
    bodyEn,
    links,
  };
}

const BpStructureSchema = z.object({
  sections: z.array(
    z.object({
      id: z.string(),
      titleIt: z.string(),
      titleEn: z.string(),
      topicIds: z.array(z.string()),
    }),
  ),
  faqs: z.array(
    z.object({
      qIt: z.string(),
      qEn: z.string(),
      aIt: z.string(),
      aEn: z.string(),
    }),
  ),
});

const BpChunkTranslationSchema = z.object({
  topics: z.array(
    z.object({
      id: z.string(),
      titleIt: z.string(),
      bodyIt: z.string(),
    }),
  ),
});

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

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is required in .env to convert best practices');
  }
  const ai = new GoogleGenAI({ apiKey });

  const bpDirs = fs
    .readdirSync(BP_ROOT)
    .filter((d) => fs.statSync(path.join(BP_ROOT, d)).isDirectory());

  console.log(`[convert-bp] Found ${bpDirs.length} best practices`);

  for (const slug of bpDirs) {
    const dir = path.join(BP_ROOT, slug);
    const contentDir = path.join(dir, 'content');
    const meta = BP_META[slug];
    if (!meta) {
      console.warn(`  ⚠ Unknown BP slug ${slug}, skipping`);
      continue;
    }

    if (!fs.existsSync(contentDir)) {
      console.log(`  ↷ ${slug}: already converted (no content/ folder)`);
      continue;
    }

    const mdFiles = fs
      .readdirSync(contentDir)
      .filter((f) => f.endsWith('.md'))
      .sort();

    const parsedTopics = mdFiles.map((f) =>
      parseBpTopicFile(fs.readFileSync(path.join(contentDir, f), 'utf8'), f),
    );

    // Call A: group topic IDs into sections + bilingual FAQs
    const structPrompt = `Sei un architetto software bilingue (Italiano e Inglese).
Organizza la best practice "${meta.titleEn}" (${meta.briefEn}).
Topic disponibili (id e titleEn):
${JSON.stringify(parsedTopics.map((t) => ({ id: t.id, titleEn: t.titleEn })))}

1. Raggruppa TUTTI i topic ID in 4-6 sezioni logiche ("sections") con "id" kebab-case, "titleIt", "titleEn", "topicIds".
2. Genera 2 FAQ pratiche bilingue ("faqs") con accenti italiani corretti.`;

    const structSchema = {
      type: 'object',
      properties: {
        sections: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              titleIt: { type: 'string' },
              titleEn: { type: 'string' },
              topicIds: { type: 'array', items: { type: 'string' } },
            },
            required: ['id', 'titleIt', 'titleEn', 'topicIds'],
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
      required: ['sections', 'faqs'],
    };

    const structRaw = await callGeminiJson({
      ai,
      prompt: structPrompt,
      schema: structSchema,
      label: `bp:${slug}:struct`,
    });
    const structData = BpStructureSchema.parse(JSON.parse(structRaw));

    // Call B: translate topics in chunks of 15
    const trTopicMap = new Map<string, { id: string; titleIt: string; bodyIt: string }>();
    const chunkSchema = {
      type: 'object',
      properties: {
        topics: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              titleIt: { type: 'string' },
              bodyIt: { type: 'string' },
            },
            required: ['id', 'titleIt', 'bodyIt'],
          },
        },
      },
      required: ['topics'],
    };

    for (let i = 0; i < parsedTopics.length; i += 15) {
      const slice = parsedTopics.slice(i, i + 15).map((t) => ({
        id: t.id,
        titleEn: t.titleEn,
        bodyEn: t.bodyEn,
      }));
      const trPrompt = `Traduci in italiano tecnico chiaro questi ${slice.length} topic della best practice "${meta.titleIt}".
Usa SEMPRE accenti italiani veri (è, perché, qualità, sicurezza, più).
Mantieni "id" identico; traduci "titleIt" e "bodyIt" (2-3 frasi chiare).
Input: ${JSON.stringify(slice)}`;

      const trRaw = await callGeminiJson({
        ai,
        prompt: trPrompt,
        schema: chunkSchema,
        label: `bp:${slug}:tr:${i}`,
      });
      const trData = BpChunkTranslationSchema.parse(JSON.parse(trRaw));
      for (const item of trData.topics) {
        trTopicMap.set(item.id, item);
      }
    }

    const aiData = { ...structData };
    const topicById = new Map(parsedTopics.map((t) => [t.id, t]));
    const assigned = new Set<string>();

    const sections: RoadmapSection[] = [];
    for (const sec of aiData.sections) {
      const topics = [];
      for (const tid of sec.topicIds) {
        const orig = topicById.get(tid);
        if (!orig || assigned.has(tid)) continue;
        assigned.add(tid);
        const tr = trTopicMap.get(tid);
        topics.push({
          id: tid,
          title: {
            it: tr?.titleIt || orig.titleEn,
            en: orig.titleEn,
          },
          children: [],
        });
      }
      if (topics.length > 0) {
        sections.push({
          id: slugifyId(sec.id || sec.titleEn),
          title: { it: sec.titleIt, en: sec.titleEn },
          topics,
        });
      }
    }

    // Ensure no topic is left unassigned
    const leftover = parsedTopics.filter((t) => !assigned.has(t.id));
    if (leftover.length > 0) {
      sections.push({
        id: 'additional-practices',
        title: { it: 'Pratiche Aggiuntive', en: 'Additional Practices' },
        topics: leftover.map((orig) => ({
          id: orig.id,
          title: {
            it: trTopicMap.get(orig.id)?.titleIt || orig.titleEn,
            en: orig.titleEn,
          },
          children: [],
        })),
      });
    }

    const content: RoadmapContentMap = {};
    for (const orig of parsedTopics) {
      const tr = trTopicMap.get(orig.id);
      content[orig.id] = {
        it: { body: tr?.bodyIt || orig.bodyEn },
        en: { body: orig.bodyEn },
        links: orig.links,
      };
    }

    const frontmatter = RoadmapFrontmatterV2Schema.parse({
      title: { it: meta.titleIt, en: meta.titleEn },
      brief: { it: meta.briefIt, en: meta.briefEn },
      description: { it: meta.briefIt, en: meta.briefEn },
      group: 'Best Practices',
      otherGroups: [],
      type: 'best-practice',
      order: meta.order,
      source: 'community',
      isNew: false,
      related: meta.related,
      faqs: aiData.faqs.map((f) => ({
        q: { it: f.qIt, en: f.qEn },
        a: { it: f.aIt, en: f.aEn },
      })),
    });

    const tree = RoadmapTreeSchema.parse({ sections });
    const validatedContent = RoadmapContentMapSchema.parse(content);

    fs.writeFileSync(
      path.join(dir, `${slug}.md`),
      serializeFrontmatterMd(frontmatter),
      'utf8',
    );
    fs.writeFileSync(
      path.join(dir, `${slug}.json`),
      JSON.stringify(tree, null, 2) + '\n',
      'utf8',
    );
    fs.writeFileSync(
      path.join(dir, 'content.json'),
      JSON.stringify(validatedContent, null, 2) + '\n',
      'utf8',
    );

    console.log(
      `  ✓ ${slug}: ${sections.length} sections, ${parsedTopics.length} topics`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
