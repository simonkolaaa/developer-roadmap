import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { CATALOG, type CatalogEntry } from './catalog';
import { callGeminiJson, loadEnvFile } from './lib/gemini-rate-limit';
import {
  humanizeFilename,
  normalizePersonalTitle,
  parseMermaidDiagram,
  parseNoteMarkdown,
  shouldExcludeNote,
  slugifyId,
} from './lib/personal-parser';
import {
  RoadmapContentMapSchema,
  RoadmapFrontmatterV2Schema,
  RoadmapTreeSchema,
  type RoadmapContentMap,
  type RoadmapSection,
  type RoadmapTopic,
} from '../src/lib/roadmap-schema';

loadEnvFile();

interface LocalTopic {
  title: string;
  json?: string;
  description?: string;
}

const PERSONAL_TOPICS_BY_SLUG: Record<string, { description: string; topics: (string | LocalTopic)[] }> = {
  'fondamenti-programmazione': {
    description: 'Basi della programmazione, algoritmi, strutture dati e complessità computazionale.',
    topics: [
      { title: 'Architettura & Fondamenti della Programmazione', json: '/roadmaps/local/programming-fundamentals.json' },
      { title: 'Variabili, Tipi di Dato e Memoria', json: '/roadmaps/local/variables-types.json' },
      { title: 'Strutture di Controllo & Cicli (If, Switch, For, While)', json: '/roadmaps/local/control-flow.json' },
      { title: 'Funzioni, Scope, Call Stack e Ricorsione', json: '/roadmaps/local/functions.json' },
      { title: 'Strutture Dati Lineari e Non-Lineari', json: '/roadmaps/local/data-structures.json' },
      { title: 'Algoritmi di Ricerca, Ordinamento e Complessità (Big-O)', json: '/roadmaps/local/algorithms.json' },
    ],
  },
  'programmazione-oggetti': {
    description: 'Principi di OOP, classi, incapsulamento, ereditarietà, polimorfismo e Design Patterns.',
    topics: [
      { title: 'Classi, Oggetti, Costruttori e Stato', json: '/roadmaps/local/oop-classes.json' },
      { title: 'Incapsulamento, Information Hiding e Visibilità', json: '/roadmaps/local/oop-encapsulation.json' },
      { title: 'Ereditarietà, Classi Astratte e Interfacce', json: '/roadmaps/local/oop-inheritance.json' },
      { title: 'Polimorfismo, Overloading, Overriding e Dynamic Binding', json: '/roadmaps/local/oop-polymorphism.json' },
      { title: 'Principi SOLID, UML e Design Patterns (GoF)', json: '/roadmaps/local/software-design.json' },
    ],
  },
  java: {
    description: "Il percorso completo per padroneggiare l'ecosistema Java, JVM e il backend enterprise.",
    topics: [
      { title: 'Java Core, Collections & Streams API', json: '/roadmaps/local/java.json' },
      { title: 'JVM Internals, ClassLoader & Garbage Collection', json: '/roadmaps/local/java-jvm.json' },
      { title: 'OOP & Design Patterns in Java', json: '/roadmaps/local/software-design.json' },
      { title: 'Persistenza, JDBC, JPA & Database', json: '/roadmaps/local/database.json' },
      { title: 'REST APIs & Enterprise Architecture', json: '/roadmaps/local/web-api.json' },
    ],
  },
  python: {
    description: 'Dalle basi avanzate del linguaggio alla Data Science, Automazione e Web Backend.',
    topics: [
      { title: 'Python Core, Decorators, Generators & Asyncio', json: '/roadmaps/local/python-advanced.json' },
      { title: 'Web Backend con Flask, Jinja2 & REST API', json: '/roadmaps/local/web-flask.json' },
      { title: 'Data Science, NumPy, Pandas & Machine Learning', json: '/roadmaps/local/python-data.json' },
      { title: 'Automation, CLI Scripting & Web Scraping', json: '/roadmaps/local/python-automation.json' },
    ],
  },
  rust: {
    description: 'Il linguaggio moderno per systems programming, performance estreme e memory safety.',
    topics: [
      { title: 'Rust Core, Cargo, Traits & Pattern Matching', json: '/roadmaps/local/rust.json' },
      { title: 'Ownership, Borrowing, Lifetimes & Error Handling', json: '/roadmaps/local/rust-ownership.json' },
    ],
  },
  go: {
    description: 'Semplicità, concorrenza nativa con Goroutines e microservizi cloud-native.',
    topics: [
      { title: 'Go Runtime, Goroutines, Channels & Scheduler', json: '/roadmaps/local/go.json' },
      { title: 'Cloud-Native Go, Docker & Kubernetes Operators', json: '/roadmaps/local/go-kubernetes.json' },
      { title: 'Microservices & High-Performance HTTP APIs', json: '/roadmaps/local/web-api.json' },
    ],
  },
  javascript: {
    description: 'Il linguaggio del web: motore V8, TypeScript, React moderno e gestione dello stato.',
    topics: [
      { title: 'Modern ESNext, Event Loop & TypeScript', json: '/roadmaps/local/js-ts.json' },
      { title: 'React Architecture, Hooks & Rendering Lifecycle', json: '/roadmaps/local/react.json' },
      { title: 'State Management (Zustand, Redux, TanStack Query)', json: '/roadmaps/local/react-state.json' },
      { title: 'Frontend Avanzato, SSR & Performance', json: '/roadmaps/local/frontend-advanced.json' },
    ],
  },
  'sviluppo-web-database': {
    description: 'Architetture web distribuite, progettazione SQL/NoSQL, API REST/GraphQL e sicurezza.',
    topics: [
      { title: 'Database Relazionali (SQL), Normalizzazione & NoSQL', json: '/roadmaps/local/database.json' },
      { title: 'API Design (REST, GraphQL, gRPC & WebSockets)', json: '/roadmaps/local/web-api.json' },
      { title: 'Authentication, OAuth2, Sessioni & JWT', json: '/roadmaps/local/web-auth.json' },
      { title: 'Web App Full-Stack con Flask & Template Engine', json: '/roadmaps/local/web-flask.json' },
    ],
  },
  'frontend-avanzato': {
    description: 'Architetture complesse, Microfrontends, Core Web Vitals, Hybrid Rendering e WebGL Shaders.',
    topics: [
      { title: 'Microfrontends, Core Web Vitals, SSR & WebGL', json: '/roadmaps/local/frontend-advanced.json' },
      { title: 'React Internals, Fiber & Concurrent Rendering', json: '/roadmaps/local/react.json' },
      { title: 'State Machines & Distributed Client State', json: '/roadmaps/local/react-state.json' },
      { title: 'TypeScript Type-Level Programming', json: '/roadmaps/local/js-ts.json' },
    ],
  },
  'backend-nodejs': {
    description: 'Sviluppo server-side ad alte prestazioni con Node.js, NestJS, Fastify, ORM e Message Queues.',
    topics: [
      { title: 'Node.js Event Loop, NestJS, Prisma & BullMQ', json: '/roadmaps/local/backend-nodejs.json' },
      { title: 'REST / GraphQL API Design & Rate Limiting', json: '/roadmaps/local/web-api.json' },
      { title: 'Database Engineering, Indexing & Redis Caching', json: '/roadmaps/local/database.json' },
      { title: 'JWT, OAuth2, RBAC & Session Hardening', json: '/roadmaps/local/web-auth.json' },
    ],
  },
  cybersecurity: {
    description: 'Sicurezza delle reti, OWASP Top 10, Crittografia applicata, Penetration Testing e Zero Trust.',
    topics: [
      { title: 'Network Security, OWASP Top 10, Crypto & Pentesting', json: '/roadmaps/local/cybersecurity.json' },
      { title: 'Web Authentication, OAuth2, JWT & Session Security', json: '/roadmaps/local/web-auth.json' },
      { title: 'API Hardening, CORS, CSRF & Gateway Protection', json: '/roadmaps/local/web-api.json' },
    ],
  },
  maturita: {
    description: "Ripasso completo e interattivo per l'esame: Architetture Rete, Database, SQL, Python, Flask e Sicurezza.",
    topics: [
      { title: 'Mappa Concettuale Completa — Dalla Rete al Deploy', json: '/roadmaps/local/maturita.json' },
      { title: 'Progettazione Database (E/R, Logica, SQL)', json: '/roadmaps/local/database.json' },
      { title: 'Backend Web con Flask & Jinja2', json: '/roadmaps/local/web-flask.json' },
      { title: 'Sicurezza Web & Autenticazione', json: '/roadmaps/local/web-auth.json' },
    ],
  },
};

interface LocalMermaidJson {
  type?: string;
  mermaid?: string;
  definitions?: Record<
    string,
    {
      title?: string;
      text?: string;
      note?: string;
      githubUrl?: string;
    }
  >;
}

const IT_NOTES_ROOT = path.resolve(process.cwd(), 'IT_notes');
const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');
const OUT_ROOT = path.resolve(process.cwd(), 'src/data/roadmaps');

function readLocalJson(jsonUrl?: string): LocalMermaidJson | null {
  if (!jsonUrl) return null;
  const rel = jsonUrl.replace(/^\/+/, '');
  const full = path.join(PUBLIC_ROOT, rel);
  if (!fs.existsSync(full)) return null;
  try {
    return JSON.parse(fs.readFileSync(full, 'utf8')) as LocalMermaidJson;
  } catch {
    return null;
  }
}

function readNoteSummary(noteRelPath: string): {
  title: string;
  body: string;
  diagram?: string;
} | null {
  const full = path.join(IT_NOTES_ROOT, noteRelPath);
  if (!fs.existsSync(full)) return null;
  const raw = fs.readFileSync(full, 'utf8');
  return parseNoteMarkdown(raw, path.basename(full));
}

function collectNotesFromDir(
  relDir: string,
): Array<{ relPath: string; title: string; body: string; diagram?: string }> {
  const fullDir = path.join(IT_NOTES_ROOT, relDir);
  if (!fs.existsSync(fullDir)) return [];
  const entries = fs.readdirSync(fullDir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const results: Array<{
    relPath: string;
    title: string;
    body: string;
    diagram?: string;
  }> = [];

  for (const entry of entries) {
    if (entry.name === '00-roadmaps' || entry.name.startsWith('.')) continue;
    const full = path.join(fullDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectNotesFromDir(path.join(relDir, entry.name)));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      const relPath = path.join(relDir, entry.name).replace(/\\/g, '/');
      const raw = fs.readFileSync(full, 'utf8');
      const parsed = parseNoteMarkdown(raw, entry.name);
      if (shouldExcludeNote(relPath, parsed.title, parsed.body, Boolean(parsed.diagram))) {
        continue;
      }
      results.push({ relPath, ...parsed });
    }
  }
  return results;
}

function buildSectionsFromItNotes(
  moduleDirs: Array<{ dir: string; sectionTitleIt: string; sectionTitleEn: string }>,
  content: RoadmapContentMap,
): RoadmapSection[] {
  const sections: RoadmapSection[] = [];
  const usedTopicIds = new Set<string>();

  for (const mod of moduleDirs) {
    const fullDir = path.join(IT_NOTES_ROOT, mod.dir);
    if (!fs.existsSync(fullDir)) continue;

    // Group by immediate subdirectories if present, otherwise use mod as a single section
    const subEntries = fs
      .readdirSync(fullDir, { withFileTypes: true })
      .filter((e) => e.name !== '00-roadmaps' && !e.name.startsWith('.'))
      .sort((a, b) => a.name.localeCompare(b.name));

    const subDirs = subEntries.filter((e) => e.isDirectory());
    if (subDirs.length > 0) {
      for (const sub of subDirs) {
        const subRel = path.join(mod.dir, sub.name).replace(/\\/g, '/');
        const notes = collectNotesFromDir(subRel);
        if (notes.length === 0) continue;

        const secTitle = normalizePersonalTitle(humanizeFilename(sub.name));
        const topics: RoadmapTopic[] = [];
        for (const note of notes) {
          let tid = slugifyId(`${sub.name}-${path.basename(note.relPath, '.md')}`);
          while (usedTopicIds.has(tid)) tid += '-n';
          usedTopicIds.add(tid);

          topics.push({
            id: tid,
            title: { it: note.title, en: note.title },
            children: [],
          });
          content[tid] = {
            it: { body: note.body },
            en: { body: note.body },
            links: [],
            ...(note.diagram ? { diagram: note.diagram } : {}),
            notePath: note.relPath,
            untranslated: true,
          };
        }

        sections.push({
          id: slugifyId(sub.name),
          title: { it: secTitle, en: secTitle },
          topics,
        });
      }
    } else {
      const notes = collectNotesFromDir(mod.dir);
      if (notes.length === 0) continue;
      const topics: RoadmapTopic[] = [];
      for (const note of notes) {
        let tid = slugifyId(`${mod.dir}-${path.basename(note.relPath, '.md')}`);
        while (usedTopicIds.has(tid)) tid += '-n';
        usedTopicIds.add(tid);

        topics.push({
          id: tid,
          title: { it: note.title, en: note.title },
          children: [],
        });
        content[tid] = {
          it: { body: note.body },
          en: { body: note.body },
          links: [],
          ...(note.diagram ? { diagram: note.diagram } : {}),
          notePath: note.relPath,
          untranslated: true,
        };
      }
      sections.push({
        id: slugifyId(mod.dir),
        title: { it: mod.sectionTitleIt, en: mod.sectionTitleEn },
        topics,
      });
    }
  }

  return sections;
}

function buildSectionsFromLocalTopics(
  slug: string,
  localTopics: (string | LocalTopic)[],
  content: RoadmapContentMap,
): RoadmapSection[] {
  const sections: RoadmapSection[] = [];
  const usedIds = new Set<string>(Object.keys(content));

  const uniqueId = (base: string) => {
    let candidate = slugifyId(base);
    while (usedIds.has(candidate)) candidate += '-x';
    usedIds.add(candidate);
    return candidate;
  };

  for (const item of localTopics) {
    const topicObj: LocalTopic =
      typeof item === 'string' ? { title: item } : item;
    const json = readLocalJson(topicObj.json);

    if (!json || !json.mermaid) {
      const tid = uniqueId(topicObj.title);
      sections.push({
        id: uniqueId(`sec-${topicObj.title}`),
        title: { it: topicObj.title, en: topicObj.title },
        topics: [
          {
            id: tid,
            title: { it: topicObj.title, en: topicObj.title },
            children: [],
          },
        ],
      });
      content[tid] = {
        it: {
          body:
            topicObj.description ||
            `Modulo dedicato a ${topicObj.title} nel percorso ${slug}.`,
        },
        en: {
          body:
            topicObj.description ||
            `Module dedicated to ${topicObj.title} in the ${slug} path.`,
        },
        links: [],
        untranslated: true,
      };
      continue;
    }

    const parsed = parseMermaidDiagram(json.mermaid);
    const defs = json.definitions || {};

    // If the mermaid diagram defines subgraphs (like maturita.json), make each subgraph a section
    if (parsed.subgraphs.length >= 2) {
      let diagramAttached = false;
      for (const sg of parsed.subgraphs) {
        const topics: RoadmapTopic[] = [];
        for (const nodeId of sg.nodeIds) {
          const def = defs[nodeId];
          const label = def?.title || parsed.nodes[nodeId] || nodeId;
          const tid = uniqueId(`${sg.title}-${nodeId}`);
          const noteSummary = def?.note ? readNoteSummary(def.note) : null;
          const bodyIt =
            def?.text ||
            noteSummary?.body ||
            `Concetto chiave: ${label}. Fa parte della sezione "${sg.title}".`;

          topics.push({
            id: tid,
            title: { it: label, en: label },
            children: [],
          });

          const attachHere = !diagramAttached;
          if (attachHere) diagramAttached = true;

          content[tid] = {
            it: { body: bodyIt },
            en: { body: bodyIt },
            links: [],
            ...(attachHere ? { diagram: json.mermaid } : {}),
            ...(def?.note ? { notePath: def.note } : {}),
            untranslated: true,
          };
        }
        if (topics.length > 0) {
          sections.push({
            id: uniqueId(`sec-${sg.title}`),
            title: { it: sg.title, en: sg.title },
            topics,
          });
        }
      }
      continue;
    }

    // Otherwise create a section for this LocalTopic, and turn its Mermaid nodes into topics
    const secId = uniqueId(`sec-${topicObj.title}`);
    const topics: RoadmapTopic[] = [];
    const nodeEntries = Object.entries(parsed.nodes);

    if (nodeEntries.length === 0) {
      const tid = uniqueId(topicObj.title);
      topics.push({
        id: tid,
        title: { it: topicObj.title, en: topicObj.title },
        children: [],
      });
      content[tid] = {
        it: { body: `Panoramica di ${topicObj.title}.` },
        en: { body: `Overview of ${topicObj.title}.` },
        links: [],
        diagram: json.mermaid,
        untranslated: true,
      };
    } else {
      for (let i = 0; i < nodeEntries.length; i++) {
        const [nodeId, label] = nodeEntries[i];
        const def = defs[nodeId];
        const title = def?.title || label;
        const tid = uniqueId(`${topicObj.title}-${nodeId}`);
        const noteSummary = def?.note ? readNoteSummary(def.note) : null;
        const bodyIt =
          def?.text ||
          noteSummary?.body ||
          `Approfondimento su "${title}" nel modulo ${topicObj.title}.`;

        topics.push({
          id: tid,
          title: { it: title, en: title },
          children: [],
        });

        content[tid] = {
          it: { body: bodyIt },
          en: { body: bodyIt },
          links: [],
          ...(i === 0 ? { diagram: json.mermaid } : {}),
          ...(def?.note ? { notePath: def.note } : {}),
          untranslated: true,
        };
      }
    }

    sections.push({
      id: secId,
      title: { it: topicObj.title, en: topicObj.title },
      topics,
    });
  }

  return sections;
}

const TranslationChunkSchema = z.object({
  sections: z
    .array(
      z.object({
        id: z.string(),
        titleEn: z.string(),
      }),
    )
    .optional()
    .default([]),
  topics: z.array(
    z.object({
      id: z.string(),
      titleEn: z.string(),
      itBody: z.string(),
      enBody: z.string(),
    }),
  ),
  faqs: z
    .array(
      z.object({
        qIt: z.string(),
        qEn: z.string(),
        aIt: z.string(),
        aEn: z.string(),
      }),
    )
    .optional()
    .default([]),
});

async function enrichAndTranslateWithGemini(
  ai: GoogleGenAI,
  entry: CatalogEntry,
  sections: RoadmapSection[],
  content: RoadmapContentMap,
): Promise<{
  faqs: Array<{ q: { it: string; en: string }; a: { it: string; en: string } }>;
  translated: boolean;
}> {
  const allTopics = sections.flatMap((s) =>
    s.topics.map((t) => ({
      id: t.id,
      titleIt: t.title.it,
      itBody: content[t.id]?.it.body ?? t.title.it,
    })),
  );

  const CHUNK_SIZE = 15;
  const faqs: Array<{ q: { it: string; en: string }; a: { it: string; en: string } }> = [];
  let anySuccess = false;

  for (let start = 0; start < allTopics.length; start += CHUNK_SIZE) {
    const chunk = allTopics.slice(start, start + CHUNK_SIZE);
    const isFirst = start === 0;
    const payload = {
      roadmap: entry.titleIt,
      ...(isFirst
        ? {
            sections: sections.map((s) => ({
              id: s.id,
              titleIt: s.title.it,
            })),
          }
        : {}),
      topics: chunk,
    };

    const prompt = `Sei un autore tecnico bilingue (Italiano e Inglese).
Roadmap: "${entry.titleIt}" (${entry.briefIt}).
Usa SEMPRE accenti italiani corretti (è, perché, qualità, entità, più).
Per ogni elemento in "topics":
- "id": esattamente lo stesso id
- "titleEn": titolo naturale e tecnico in inglese
- "itBody": 2-3 frasi chiare in italiano (migliora solo se segnaposto generico, altrimenti mantieni fedelmente correggendo accenti)
- "enBody": traduzione chiara e tecnica in inglese (2-3 frasi)
${isFirst ? 'Traduci anche "sections" (id, titleEn) e genera 2-3 FAQ bilingue utili.' : 'Lascia sections e faqs vuoti.'}

Input:
${JSON.stringify(payload)}`;

    const responseSchema = {
      type: 'object',
      properties: {
        sections: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              titleEn: { type: 'string' },
            },
            required: ['id', 'titleEn'],
          },
        },
        topics: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              titleEn: { type: 'string' },
              itBody: { type: 'string' },
              enBody: { type: 'string' },
            },
            required: ['id', 'titleEn', 'itBody', 'enBody'],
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
      required: ['topics'],
    };

    const rawText = await callGeminiJson({
      ai,
      prompt,
      schema: responseSchema,
      label: `${entry.slug} chunk ${start}`,
    });

    const parsed = TranslationChunkSchema.parse(JSON.parse(rawText));
    anySuccess = true;

    if (parsed.sections.length > 0) {
      const secMap = new Map(parsed.sections.map((s) => [s.id, s.titleEn]));
      for (const sec of sections) {
        const enTitle = secMap.get(sec.id);
        if (enTitle) sec.title.en = enTitle;
      }
    }

    const topicMap = new Map(parsed.topics.map((t) => [t.id, t]));
    for (const sec of sections) {
      for (const top of sec.topics) {
        const tr = topicMap.get(top.id);
        if (tr) {
          top.title.en = tr.titleEn || top.title.it;
          const entryContent = content[top.id];
          if (entryContent) {
            if (tr.itBody?.trim()) entryContent.it.body = tr.itBody.trim();
            if (tr.enBody?.trim()) {
              entryContent.en.body = tr.enBody.trim();
              delete entryContent.untranslated;
            }
          }
        }
      }
    }

    if (isFirst && parsed.faqs.length > 0) {
      for (const f of parsed.faqs) {
        faqs.push({
          q: { it: f.qIt, en: f.qEn },
          a: { it: f.aIt, en: f.aEn },
        });
      }
    }
  }

  return { faqs, translated: anySuccess };
}

function serializeFrontmatterMd(fm: z.infer<typeof RoadmapFrontmatterV2Schema>): string {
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

function isAlreadyValidV2(slug: string): boolean {
  const dir = path.join(OUT_ROOT, slug);
  const mdPath = path.join(dir, `${slug}.md`);
  const treePath = path.join(dir, `${slug}.json`);
  const contentPath = path.join(dir, 'content.json');
  if (!fs.existsSync(mdPath) || !fs.existsSync(treePath) || !fs.existsSync(contentPath)) {
    return false;
  }
  try {
    const tree = JSON.parse(fs.readFileSync(treePath, 'utf8'));
    const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));
    if (
      !RoadmapTreeSchema.safeParse(tree).success ||
      !RoadmapContentMapSchema.safeParse(content).success
    ) {
      return false;
    }
    return !Object.values(content).some((entry: any) => entry?.untranslated === true);
  } catch {
    return false;
  }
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
  const skipAi = args.includes('--skip-ai');
  const force = args.includes('--force');

  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey && !skipAi ? new GoogleGenAI({ apiKey }) : null;

  const personalEntries = CATALOG.filter(
    (c) => c.source === 'personal' && (!onlySlug || c.slug === onlySlug),
  );

  console.log(
    `[build-personal] Building ${personalEntries.length} personal roadmaps (AI translation: ${ai ? 'ON' : 'OFF'}, force: ${force})`,
  );

  await runWithConcurrency(personalEntries, 3, async (entry) => {
    if (!force && !onlySlug && isAlreadyValidV2(entry.slug)) {
      console.log(`  ↷ ${entry.slug}: already valid V2, skipping`);
      return;
    }

    const localDef = PERSONAL_TOPICS_BY_SLUG[entry.slug];
    const content: RoadmapContentMap = {};
    let sections: RoadmapSection[] = [];

    if (entry.slug === 'fondamenti-programmazione') {
      const noteSections = buildSectionsFromItNotes(
        [
          {
            dir: '00_Introduzione_al_Corso',
            sectionTitleIt: 'Introduzione al Corso',
            sectionTitleEn: 'Course Introduction',
          },
          {
            dir: '01_Fondamenti_di_Programmazione',
            sectionTitleIt: 'Fondamenti di Programmazione',
            sectionTitleEn: 'Programming Fundamentals',
          },
        ],
        content,
      );
      const localSections = localDef?.topics
        ? buildSectionsFromLocalTopics(entry.slug, localDef.topics, content)
        : [];
      sections = [...noteSections, ...localSections];
    } else if (entry.slug === 'programmazione-oggetti') {
      const noteSections = buildSectionsFromItNotes(
        [
          {
            dir: '02_Programmazione_a_Oggetti',
            sectionTitleIt: 'Programmazione a Oggetti',
            sectionTitleEn: 'Object-Oriented Programming',
          },
        ],
        content,
      );
      const localSections = localDef?.topics
        ? buildSectionsFromLocalTopics(entry.slug, localDef.topics, content)
        : [];
      sections = [...noteSections, ...localSections];
    } else if (entry.slug === 'sviluppo-web-database') {
      const noteSections = buildSectionsFromItNotes(
        [
          {
            dir: '03_Sviluppo_Web_e_Database',
            sectionTitleIt: 'Sviluppo Web e Database',
            sectionTitleEn: 'Web & Database Development',
          },
        ],
        content,
      );
      const localSections = localDef?.topics
        ? buildSectionsFromLocalTopics(entry.slug, localDef.topics, content)
        : [];
      sections = [...noteSections, ...localSections];
    } else if (entry.slug === 'maturita') {
      const localSections = localDef?.topics
        ? buildSectionsFromLocalTopics(entry.slug, localDef.topics, content)
        : [];
      const projSections = buildSectionsFromItNotes(
        [
          {
            dir: '_Progetti',
            sectionTitleIt: 'Progetti e Requisiti',
            sectionTitleEn: 'Projects & Requirements',
          },
        ],
        content,
      );
      sections = [...localSections, ...projSections];
    } else if (localDef?.topics) {
      sections = buildSectionsFromLocalTopics(
        entry.slug,
        localDef.topics,
        content,
      );
    }

    if (sections.length === 0) {
      console.warn(`[build-personal] Skipping ${entry.slug}: no sections built`);
      return;
    }

    let faqs: Array<{
      q: { it: string; en: string };
      a: { it: string; en: string };
    }> = [
      {
        q: {
          it: `Come studiare il percorso ${entry.titleIt}?`,
          en: `How should I study the ${entry.titleEn} path?`,
        },
        a: {
          it: 'Segui le sezioni dall’alto verso il basso, segna i nodi completati e consulta gli appunti personali curati.',
          en: 'Follow the sections top to bottom, mark completed nodes, and review the curated personal notes.',
        },
      },
    ];

    if (ai) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const res = await enrichAndTranslateWithGemini(
            ai,
            entry,
            sections,
            content,
          );
          if (res.faqs.length > 0) faqs = res.faqs;
          console.log(`  ✓ ${entry.slug}: translated & enriched via Gemini`);
          break;
        } catch (err: any) {
          if (attempt === 2) {
            console.warn(
              `  ⚠ ${entry.slug}: Gemini fallback to IT (${err?.message || err})`,
            );
          } else {
            await new Promise((r) => setTimeout(r, 1500));
          }
        }
      }
    }

    const frontmatter = RoadmapFrontmatterV2Schema.parse({
      title: { it: entry.titleIt, en: entry.titleEn },
      brief: { it: entry.briefIt, en: entry.briefEn },
      description: {
        it: localDef?.description || entry.briefIt,
        en: entry.briefEn,
      },
      group: entry.group,
      otherGroups: entry.otherGroups ?? [],
      type: entry.type,
      order: entry.order,
      source: 'personal',
      isNew: Boolean(entry.isNew),
      related: entry.related,
      faqs,
    });

    const tree = RoadmapTreeSchema.parse({ sections });
    const validatedContent = RoadmapContentMapSchema.parse(content);

    const outDir = path.join(OUT_ROOT, entry.slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(
      path.join(outDir, `${entry.slug}.md`),
      serializeFrontmatterMd(frontmatter),
      'utf8',
    );
    fs.writeFileSync(
      path.join(outDir, `${entry.slug}.json`),
      JSON.stringify(tree, null, 2) + '\n',
      'utf8',
    );
    fs.writeFileSync(
      path.join(outDir, 'content.json'),
      JSON.stringify(validatedContent, null, 2) + '\n',
      'utf8',
    );

    const topicCount = sections.reduce((acc, s) => acc + s.topics.length, 0);
    console.log(
      `  → wrote ${entry.slug} (${sections.length} sections, ${topicCount} topics)`,
    );
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
