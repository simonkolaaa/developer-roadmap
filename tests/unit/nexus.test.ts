import { describe, expect, it } from 'vitest';
import {
  CustomRoadmapPayloadSchema,
  RoadmapContentMapSchema,
  RoadmapFrontmatterV2Schema,
  RoadmapTreeSchema,
} from '../../src/lib/roadmap-schema';
import {
  normalizePersonalTitle,
  parseMermaidDiagram,
  parseNoteMarkdown,
  shouldExcludeNote,
  slugifyId,
} from '../../scripts/lib/personal-parser';
import { localizePath, switchLangPath, t } from '../../src/i18n/ui';
import {
  createBlankCustomRoadmap,
  decodeSharePayload,
  encodeSharePayload,
} from '../../src/lib/custom-roadmaps';
import { buildRoadmapFlow } from '../../src/lib/roadmap-flow-layout';

describe('roadmap-schema', () => {
  it('validates frontmatter, tree, and content map', () => {
    const fm = RoadmapFrontmatterV2Schema.parse({
      title: { it: 'Rust', en: 'Rust' },
      brief: { it: 'Breve', en: 'Brief' },
      description: { it: 'Desc IT', en: 'Desc EN' },
      group: 'Languages / Platforms',
      type: 'skill',
      order: 5,
      source: 'personal',
    });
    expect(fm.otherGroups).toEqual([]);
    expect(fm.faqs).toEqual([]);

    const tree = RoadmapTreeSchema.parse({
      sections: [
        {
          id: 'core',
          title: { it: 'Basi', en: 'Basics' },
          topics: [
            {
              id: 'ownership',
              title: { it: 'Ownership', en: 'Ownership' },
              children: [],
            },
          ],
        },
      ],
    });
    expect(tree.sections[0].topics[0].id).toBe('ownership');

    const content = RoadmapContentMapSchema.parse({
      ownership: {
        it: { body: 'Gestione memoria.' },
        en: { body: 'Memory management.' },
        links: [
          {
            title: 'Rust Book',
            url: 'https://doc.rust-lang.org/book/',
            kind: 'doc',
          },
        ],
      },
    });
    expect(content.ownership.links).toHaveLength(1);
  });
});

describe('personal-parser', () => {
  it('parses markdown title, paragraph, and mermaid block', () => {
    const sample = `# Variabili e Tipi\n\nLe variabili conservano valori in memoria.\n\n\`\`\`mermaid\ngraph TD\n  A[Var] --> B[Tipo]\n\`\`\`\n`;
    const parsed = parseNoteMarkdown(sample, '01_variabili.md');
    expect(parsed.title).toBe('Variabili e Tipi');
    expect(parsed.body).toContain('Le variabili conservano valori');
    expect(parsed.diagram).toContain('A[Var] --> B[Tipo]');
  });

  it('parses mermaid subgraphs, nodes, and edges', () => {
    const diagram = `graph TD\n  subgraph 1. Reti\n    N1[HTTP] --> N2[HTTPS]\n  end\n  subgraph 2. Dati\n    D1[SQL] --> D2[ACID]\n  end`;
    const g = parseMermaidDiagram(diagram);
    expect(g.subgraphs).toHaveLength(2);
    expect(g.subgraphs[0].nodeIds).toEqual(['N1', 'N2']);
    expect(g.nodes.D1).toBe('SQL');
    expect(g.edges).toHaveLength(2);
  });

  it('filters school meta notes and normalizes personal titles', () => {
    expect(
      shouldExcludeNote(
        '00_Intro/00_Piano_di_Lavoro_Modulo_00.md',
        'Piano di Lavoro: Modulo 00',
        'Obiettivi del modulo',
        false,
      ),
    ).toBe(true);
    expect(
      shouldExcludeNote(
        '00_Intro/01_Scaletta_Primo_Giorno.md',
        '📚 Scaletta primo giorno di scuola',
        'Scaletta',
        false,
      ),
    ).toBe(true);
    expect(
      shouldExcludeNote('01_Core/02_Variabili.md', 'Variabili', 'Testo lungo e completo per studiare bene le variabili.', false),
    ).toBe(false);
    expect(normalizePersonalTitle('🐍 Progetto di Natale: Python Challenge (Classe 3^)')).toBe(
      'Progetto: Python Challenge',
    );
    expect(normalizePersonalTitle('Lezione 2: Costruttori e `class`')).toBe(
      'Costruttori e class',
    );
  });

  it('slugifies accented strings cleanly', () => {
    expect(slugifyId('Ereditarietà & Polimorfismo!')).toBe(
      'ereditarieta-polimorfismo',
    );
  });
});

describe('i18n helpers', () => {
  it('localizes and switches IT/EN paths cleanly', () => {
    expect(localizePath('/', 'it')).toBe('/');
    expect(localizePath('/', 'en')).toBe('/en');
    expect(localizePath('/roadmaps', 'en')).toBe('/en/roadmaps');
    expect(localizePath('/en/roadmaps', 'it')).toBe('/roadmaps');
    expect(switchLangPath('/en/rust', 'it')).toBe('/rust');
    expect(switchLangPath('/rust', 'en')).toBe('/en/rust');
    expect(t('it', 'nav.roadmaps')).toBe('Roadmaps');
    expect(t('en', 'nav.myRoadmaps')).toBe('My Maps');
  });
});

describe('custom-roadmaps share encoder/decoder', () => {
  it('round-trips a custom roadmap payload cleanly', async () => {
    const blank = createBlankCustomRoadmap('Test Mappa', 'Test Map');
    expect(CustomRoadmapPayloadSchema.safeParse(blank).success).toBe(true);

    const encoded = await encodeSharePayload(blank);
    const decoded = await decodeSharePayload(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.frontmatter.title.it).toBe('Test Mappa');
    expect(decoded?.tree.sections[0].topics[0].id).toBe('introduzione');
  });
});

describe('roadmap-flow-layout', () => {
  const sampleTree = RoadmapTreeSchema.parse({
    sections: [
      {
        id: 'sec-1',
        title: { it: 'Fondamenti', en: 'Fundamentals' },
        topics: [
          {
            id: 't-1',
            title: { it: 'Variabili e Tipi', en: 'Variables & Types' },
            children: [
              { id: 'c-1', title: { it: 'Stringhe', en: 'Strings' } },
              { id: 'c-2', title: { it: 'Numeri', en: 'Numbers' } },
            ],
          },
          {
            id: 't-2',
            title: { it: 'Controllo di Flusso', en: 'Control Flow' },
            optional: true,
            children: [],
          },
        ],
      },
      {
        id: 'sec-2',
        title: { it: 'Avanzato', en: 'Advanced' },
        topics: [
          {
            id: 't-3',
            title: { it: 'Async & Promises', en: 'Async & Promises' },
            children: [],
          },
        ],
      },
    ],
  });

  it('builds milestones, inline rows, fan stacks, 2xN grids, dashed sub-nodes, and status edge colors', () => {
    const flow = buildRoadmapFlow({
      slug: 'fondamenti-programmazione',
      tree: sampleTree,
      lang: 'it',
      progress: { 't-1': 'done', 'c-1': 'learning' },
      collapsedSections: {},
    });

    const milestones = flow.nodes.filter((n) => n.type === 'milestone');
    const topics = flow.nodes.filter((n) => n.type === 'topic');
    const subtopics = flow.nodes.filter((n) => n.type === 'subtopic');
    const notes = flow.nodes.filter((n) => n.type === 'simonNote');

    expect(milestones).toHaveLength(2);
    expect(topics).toHaveLength(3);
    expect(subtopics).toHaveLength(2);
    expect(notes.length).toBeGreaterThanOrEqual(1);

    // Alternating sides inside sec-1 (has children -> fan stack)
    expect(topics[0].position.x).toBeLessThan(0);
    expect(topics[1].position.x).toBeGreaterThan(0);

    // Subtopics sit further out on the same side as their parent
    expect(subtopics[0].position.x).toBeLessThan(topics[0].position.x);
    expect(subtopics[1].position.y).toBeGreaterThan(subtopics[0].position.y);

    // Single continuous vertical spine connects sec-1 -> sec-2
    const spine = flow.edges.find(
      (e) => e.id === 'spine-milestone-sec-1-milestone-sec-2',
    );
    expect(spine?.type).toBe('straight');

    // Progress-colored edges (dashed Bezier curves)
    const doneEdge = flow.edges.find(
      (e) => e.id === 'edge-milestone-sec-1-topic-t-1',
    );
    expect(doneEdge?.style.stroke).toBe('#10B981');
    expect(doneEdge?.type).toBe('default');

    const subLearningEdge = flow.edges.find(
      (e) => e.id === 'subedge-topic-t-1-sub-c-1',
    );
    expect(subLearningEdge?.style.stroke).toBe('#22D3EE');
    expect(subLearningEdge?.animated).toBe(true);
  });

  it('uses compact 2xN grids for 8+ simple options and inline rows for 2-3 simple topics', () => {
    const richTree = RoadmapTreeSchema.parse({
      sections: [
        {
          id: 'inline-sec',
          title: { it: 'Basi Web', en: 'Web Basics' },
          topics: [
            { id: 'html', title: { it: 'HTML', en: 'HTML' }, children: [] },
            { id: 'css', title: { it: 'CSS', en: 'CSS' }, children: [] },
            { id: 'js', title: { it: 'JS', en: 'JS' }, children: [] },
          ],
        },
        {
          id: 'grid-sec',
          title: { it: 'Linguaggi', en: 'Languages' },
          topics: Array.from({ length: 8 }, (_, i) => ({
            id: `lang-${i}`,
            title: { it: `Lang ${i}`, en: `Lang ${i}` },
            children: [],
          })),
        },
      ],
    });

    const flow = buildRoadmapFlow({
      tree: richTree,
      lang: 'it',
      progress: {},
      collapsedSections: {},
    });

    // Inline row: all 3 topics share the exact same Y below the milestone
    const inlineTopics = flow.nodes.filter(
      (n) => n.type === 'topic' && ['topic-html', 'topic-css', 'topic-js'].includes(n.id),
    );
    expect(inlineTopics).toHaveLength(3);
    expect(inlineTopics[0].position.y).toBe(inlineTopics[1].position.y);
    expect(inlineTopics[1].position.y).toBe(inlineTopics[2].position.y);

    // 2xN grid: 4 distinct X columns (2 left, 2 right)
    const gridTopics = flow.nodes.filter(
      (n) => n.type === 'topic' && n.id.startsWith('topic-lang-'),
    );
    expect(gridTopics).toHaveLength(8);
    const uniqueXs = new Set(gridTopics.map((n) => n.position.x));
    expect(uniqueXs.size).toBe(4);
  });

  it('hides topics and subtopics when a section is collapsed', () => {
    const flow = buildRoadmapFlow({
      tree: sampleTree,
      lang: 'en',
      progress: {},
      collapsedSections: { 'sec-1': true },
    });

    expect(flow.nodes.filter((n) => n.type === 'milestone')).toHaveLength(2);
    expect(flow.nodes.filter((n) => n.type === 'topic')).toHaveLength(1);
    expect(flow.nodes.filter((n) => n.type === 'subtopic')).toHaveLength(0);
    expect(flow.sectionIndex[0].collapsed).toBe(true);
    expect(flow.sectionIndex[0].title).toBe('Fundamentals');
  });
});
