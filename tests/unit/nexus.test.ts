import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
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
import {
  buildRoadmapFlow,
  computeInitialFlowViewport,
  isViewportAlreadyFitted,
} from '../../src/lib/roadmap-flow-layout';
import { canAccessMyMaps } from '../../src/lib/auth-access';
import { mergeCloudAndLocalState } from '../../src/lib/cloud-sync';
import { getTopicPersonalTip } from '../../src/data/personal-notes';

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

  it('preserves bullet lists after colon and never truncates abruptly on ":"', () => {
    const sample = `# Perché Scrivere Test?

Il testing manuale va bene per script brevi, ma ha enormi limiti quando i progetti crescono:

- **È noioso e ripetitivo:** Devi rilanciare tutto ogni volta.
- **È soggetto a errori:** Facile dimenticare un caso limite.
- **Non è scalabile:** Testare 50 funzioni a mano non regge.`;
    const parsed = parseNoteMarkdown(sample, '02_Perche_Scrivere_Test.md');
    expect(parsed.body.trim().endsWith(':')).toBe(false);
    expect(parsed.body).toContain('\n- **È noioso e ripetitivo:**');
    expect(parsed.body).toContain('\n- **Non è scalabile:**');
  });

  it('keeps short non-mermaid code fences like project trees', () => {
    const sample = `# Primo Test\n\nStruttura standard:\n\n\`\`\`text\napp/\n  src/\n  tests/\n\`\`\`\n`;
    const parsed = parseNoteMarkdown(sample, '03_pytest.md');
    expect(parsed.body).toContain('```text');
    expect(parsed.body).toContain('tests/');
    expect(parsed.body.trim().endsWith(':')).toBe(false);
  });

  it('returns personal tip only when explicitly defined (no generic fallback)', () => {
    expect(getTopicPersonalTip('maturita', '3-interazione-dati-si')).toBeDefined();
    expect(getTopicPersonalTip('maturita', '1-ecosistema-python-py1')).toBeDefined();
    expect(getTopicPersonalTip('maturita', 'unmapped-topic-id')).toBeUndefined();
    expect(getTopicPersonalTip('fondamenti-programmazione', 'some-random-id')).toBeUndefined();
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

describe('roadmap-flow-layout (Phased 2D Regions)', () => {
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
          { id: 't-2', title: { it: 'Cicli', en: 'Loops' }, children: [] },
          { id: 't-3', title: { it: 'Funzioni', en: 'Functions' }, children: [] },
          { id: 't-4', title: { it: 'Note extra', en: 'Extra' }, optional: true, children: [] },
        ],
      },
      {
        id: 'sec-2',
        title: { it: 'Strutture Dati', en: 'Data Structures' },
        topics: [
          { id: 't-5', title: { it: 'Array', en: 'Arrays' }, children: [] },
        ],
      },
      {
        id: 'sec-3',
        title: { it: 'Algoritmi', en: 'Algorithms' },
        topics: [
          { id: 't-6', title: { it: 'Sorting', en: 'Sorting' }, children: [] },
        ],
      },
      {
        id: 'sec-4',
        title: { it: 'Avanzato', en: 'Advanced' },
        topics: [
          { id: 't-7', title: { it: 'Async & Promises', en: 'Async & Promises' }, children: [] },
        ],
      },
    ],
  });

  it('defaults to Phase 1 showing 3 horizontal regions with capped Core priority and integrated Nota di Simon', () => {
    const flow = buildRoadmapFlow({
      slug: 'fondamenti-programmazione',
      tree: sampleTree,
      lang: 'it',
      progress: { 't-1': 'done', 't-2': 'done', 't-3': 'done', 't-4': 'done' },
      activePhase: 0,
    });

    expect(flow.phases).toHaveLength(2);
    expect(flow.nodes).toHaveLength(3);
    expect(flow.nodes.every((n) => n.type === 'region')).toBe(true);

    // Horizontal row layout (same Y, increasing X)
    expect(flow.nodes[0].position.y).toBe(flow.nodes[1].position.y);
    expect(flow.nodes[1].position.x).toBeGreaterThan(flow.nodes[0].position.x);
    expect(flow.nodes[2].position.x).toBeGreaterThan(flow.nodes[1].position.x);

    // Real priority cap: <=5 topics -> max 2 core nodes in sec-1
    const sec1Data = flow.nodes[0].data as any;
    const coreCount = sec1Data.topics.filter((t: any) => t.priority === 'core').length;
    expect(coreCount).toBe(2);
    expect(sec1Data.topics[3].priority).toBe('optional');
    expect(sec1Data.personalNote).toBeTruthy();

    // Smoothstep region-to-region edges (emerald when prev region 100% done)
    expect(flow.edges).toHaveLength(2);
    expect(flow.edges[0].type).toBe('smoothstep');
    expect(flow.edges[0].style.stroke).toBe('#10B981');
  });

  it('renders all phases in horizontal rows when activePhase is all', () => {
    const flow = buildRoadmapFlow({
      tree: sampleTree,
      lang: 'en',
      progress: {},
      activePhase: 'all',
    });

    expect(flow.nodes).toHaveLength(4);
    expect(flow.nodes[3].position.y).toBeGreaterThan(flow.nodes[0].position.y);
    expect(flow.nodes[3].data.sectionTitle).toBe('Advanced');
  });

  it('validates come-iniziare-un-progetto V2 personal roadmap (12 modules, 48 topics, 4 phase notes, 7 diagrams, 0 colons)', () => {
    const baseDir = path.resolve(
      process.cwd(),
      'src/data/roadmaps/come-iniziare-un-progetto',
    );
    const mdRaw = fs.readFileSync(
      path.join(baseDir, 'come-iniziare-un-progetto.md'),
      'utf8',
    );
    const fm = RoadmapFrontmatterV2Schema.parse(matter(mdRaw).data);
    expect(fm.source).toBe('personal');
    expect(fm.type).toBe('role');
    expect(fm.order).toBe(1);
    expect(fm.isNew).toBe(true);

    const tree = RoadmapTreeSchema.parse(
      JSON.parse(
        fs.readFileSync(
          path.join(baseDir, 'come-iniziare-un-progetto.json'),
          'utf8',
        ),
      ),
    );
    expect(tree.sections).toHaveLength(12);
    const topics = tree.sections.flatMap((s) => s.topics);
    expect(topics).toHaveLength(48);
    expect(tree.sections.filter((s) => s.personalNote)).toHaveLength(4);

    const content = RoadmapContentMapSchema.parse(
      JSON.parse(fs.readFileSync(path.join(baseDir, 'content.json'), 'utf8')),
    );
    const entries = Object.values(content);
    expect(entries).toHaveLength(48);
    expect(entries.filter((e) => e.diagram).length).toBeGreaterThanOrEqual(7);
    expect(entries.filter((e) => e.personalTip).length).toBe(8);
    for (const entry of entries) {
      expect(entry.it.body.trim().endsWith(':')).toBe(false);
      expect(entry.en.body.trim().endsWith(':')).toBe(false);
    }
  });

  it('validates the 4 new IT-notes personal roadmaps (ai-e-utilizzo-pratico, sistemi-e-reti, tpsit, gpoi) and maturita 80/100 update', () => {
    const specs = [
      { slug: 'ai-e-utilizzo-pratico', modules: 12, phaseNotes: 4, minDiagrams: 5, group: 'Machine Learning' },
      { slug: 'sistemi-e-reti', modules: 12, phaseNotes: 4, minDiagrams: 5, group: 'Sistemi & Reti' },
      { slug: 'tpsit', modules: 9, phaseNotes: 3, minDiagrams: 4, group: 'Web Development' },
      { slug: 'gpoi', modules: 9, phaseNotes: 3, minDiagrams: 4, group: 'Management' },
    ];

    for (const spec of specs) {
      const baseDir = path.resolve(process.cwd(), 'src/data/roadmaps', spec.slug);
      const fm = RoadmapFrontmatterV2Schema.parse(
        matter(fs.readFileSync(path.join(baseDir, `${spec.slug}.md`), 'utf8')).data,
      );
      expect(fm.source).toBe('personal');
      expect(fm.isNew).toBe(true);
      expect(fm.group).toBe(spec.group);
      expect(fm.otherGroups).toContain('Percorsi Personali');

      const tree = RoadmapTreeSchema.parse(
        JSON.parse(fs.readFileSync(path.join(baseDir, `${spec.slug}.json`), 'utf8')),
      );
      expect(tree.sections).toHaveLength(spec.modules);
      expect(tree.sections.filter((s) => s.personalNote)).toHaveLength(spec.phaseNotes);

      const content = RoadmapContentMapSchema.parse(
        JSON.parse(fs.readFileSync(path.join(baseDir, 'content.json'), 'utf8')),
      );
      const entries = Object.values(content);
      expect(entries.filter((e) => e.diagram).length).toBeGreaterThanOrEqual(spec.minDiagrams);
      for (const entry of entries) {
        expect(entry.it.body.trim().endsWith(':')).toBe(false);
        expect(entry.en.body.trim().endsWith(':')).toBe(false);
      }
    }

    const matFm = RoadmapFrontmatterV2Schema.parse(
      matter(
        fs.readFileSync(
          path.resolve(process.cwd(), 'src/data/roadmaps/maturita/maturita.md'),
          'utf8',
        ),
      ).data,
    );
    expect(matFm.brief.it).toContain('80/100');
    expect(matFm.brief.en).toContain('80/100');
    expect(matFm.related).toEqual(
      expect.arrayContaining(['sistemi-e-reti', 'tpsit', 'gpoi']),
    );
  });

  it('validates formati-dati-e-markup, gerarchia-linguaggi, and the 4 new Best Practices V2', () => {
    for (const spec of [
      { slug: 'formati-dati-e-markup', modules: 12, phaseNotes: 4, minDiagrams: 4 },
      { slug: 'gerarchia-linguaggi', modules: 12, phaseNotes: 4, minDiagrams: 3 },
    ]) {
      const baseDir = path.resolve(process.cwd(), 'src/data/roadmaps', spec.slug);
      const fm = RoadmapFrontmatterV2Schema.parse(
        matter(fs.readFileSync(path.join(baseDir, `${spec.slug}.md`), 'utf8')).data,
      );
      expect(fm.source).toBe('personal');
      expect(fm.type).toBe('skill');
      expect(fm.isNew).toBe(true);
      expect(fm.otherGroups).toContain('Percorsi Personali');

      const tree = RoadmapTreeSchema.parse(
        JSON.parse(fs.readFileSync(path.join(baseDir, `${spec.slug}.json`), 'utf8')),
      );
      expect(tree.sections).toHaveLength(spec.modules);
      expect(tree.sections.filter((s) => s.personalNote)).toHaveLength(spec.phaseNotes);

      const content = RoadmapContentMapSchema.parse(
        JSON.parse(fs.readFileSync(path.join(baseDir, 'content.json'), 'utf8')),
      );
      const entries = Object.values(content);
      expect(entries.filter((e) => e.diagram).length).toBeGreaterThanOrEqual(spec.minDiagrams);
      for (const entry of entries) {
        expect(entry.it.body.trim().endsWith(':')).toBe(false);
        expect(entry.en.body.trim().endsWith(':')).toBe(false);
      }
    }

    for (const bpSlug of [
      'git-workflow',
      'clean-code-architettura',
      'docker-produzione',
      'database-sql-design',
    ]) {
      const baseDir = path.resolve(process.cwd(), 'src/data/best-practices', bpSlug);
      const fm = RoadmapFrontmatterV2Schema.parse(
        matter(fs.readFileSync(path.join(baseDir, `${bpSlug}.md`), 'utf8')).data,
      );
      expect(fm.type).toBe('best-practice');
      expect(fm.group).toBe('Best Practices');
      expect(fm.isNew).toBe(true);

      const tree = RoadmapTreeSchema.parse(
        JSON.parse(fs.readFileSync(path.join(baseDir, `${bpSlug}.json`), 'utf8')),
      );
      expect(tree.sections.length).toBeGreaterThanOrEqual(3);

      const content = RoadmapContentMapSchema.parse(
        JSON.parse(fs.readFileSync(path.join(baseDir, 'content.json'), 'utf8')),
      );
      for (const entry of Object.values(content)) {
        expect(entry.it.body.trim().endsWith(':')).toBe(false);
        expect(entry.en.body.trim().endsWith(':')).toBe(false);
      }
    }
  });

  it('merges local and Supabase cloud state non-destructively (progress, bookmarks, custom maps)', () => {
    const olderLocalMap = {
      ...createBlankCustomRoadmap('Mappa Vecchia', 'Old Map', 'map-1'),
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    };
    const newerRemoteMap = {
      ...createBlankCustomRoadmap('Mappa Aggiornata', 'Updated Map', 'map-1'),
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-27T12:00:00.000Z',
    };
    const localOnlyMap = {
      ...createBlankCustomRoadmap('Solo Locale', 'Local Only', 'map-2'),
      createdAt: '2026-12-27T11:00:00.000Z',
      updatedAt: '2026-12-27T11:00:00.000Z',
    };

    const merged = mergeCloudAndLocalState(
      {
        progress: {
          maturita: { py1: 'done', py2: 'learning' },
          tpsit: { t1: 'skip' },
        },
        bookmarks: ['roadmap:maturita'],
        custom_maps: [olderLocalMap, localOnlyMap],
      },
      {
        progress: {
          maturita: { py1: 'learning', py2: 'done', py3: 'done' },
          gpoi: { g1: 'done' },
        },
        bookmarks: ['best-practice:git-workflow', 'roadmap:maturita'],
        custom_maps: [newerRemoteMap],
      },
    );

    // Higher mastery preserved (done > learning > skip) and union of all roadmaps
    expect(merged.progress.maturita).toEqual({
      py1: 'done',
      py2: 'done',
      py3: 'done',
    });
    expect(merged.progress.tpsit).toEqual({ t1: 'skip' });
    expect(merged.progress.gpoi).toEqual({ g1: 'done' });

    // Deduplicated union of bookmarks
    expect(merged.bookmarks).toEqual([
      'best-practice:git-workflow',
      'roadmap:maturita',
    ]);

    // Union of custom maps keeping newer version of map-1 + preserving map-2
    expect(merged.custom_maps).toHaveLength(2);
    const map1 = merged.custom_maps.find((m) => m.id === 'map-1');
    const map2 = merged.custom_maps.find((m) => m.id === 'map-2');
    expect(map1?.frontmatter.title.it).toBe('Mappa Aggiornata');
    expect(map2?.frontmatter.title.it).toBe('Solo Locale');
  });

  it('validates anatomia-progetto-moderno, npm-playwright-e2e, ai-agent-workflow, and programmazione-moderna-vs-tradizionale V2 bundles', () => {
    for (const spec of [
      { slug: 'anatomia-progetto-moderno', modules: 6, topics: 18, phaseNotes: 2, minDiagrams: 2 },
      { slug: 'npm-playwright-e2e', modules: 6, topics: 18, phaseNotes: 2, minDiagrams: 1 },
    ]) {
      const baseDir = path.resolve(process.cwd(), 'src/data/roadmaps', spec.slug);
      const fm = RoadmapFrontmatterV2Schema.parse(
        matter(fs.readFileSync(path.join(baseDir, `${spec.slug}.md`), 'utf8')).data,
      );
      expect(fm.source).toBe('personal');
      expect(fm.type).toBe('skill');
      expect(fm.isNew).toBe(true);
      expect(fm.otherGroups).toContain('Percorsi Personali');

      const tree = RoadmapTreeSchema.parse(
        JSON.parse(fs.readFileSync(path.join(baseDir, `${spec.slug}.json`), 'utf8')),
      );
      expect(tree.sections).toHaveLength(spec.modules);
      const topics = tree.sections.flatMap((s) => s.topics);
      expect(topics).toHaveLength(spec.topics);
      expect(tree.sections.filter((s) => s.personalNote)).toHaveLength(spec.phaseNotes);

      const content = RoadmapContentMapSchema.parse(
        JSON.parse(fs.readFileSync(path.join(baseDir, 'content.json'), 'utf8')),
      );
      const entries = Object.values(content);
      expect(entries).toHaveLength(spec.topics);
      expect(entries.filter((e) => e.diagram).length).toBeGreaterThanOrEqual(spec.minDiagrams);
      for (const entry of entries) {
        expect(entry.it.body.trim().length).toBeGreaterThanOrEqual(180);
        expect(entry.en.body.trim().length).toBeGreaterThanOrEqual(180);
        expect(entry.it.body.trim().endsWith(':')).toBe(false);
        expect(entry.en.body.trim().endsWith(':')).toBe(false);
      }
    }

    for (const bpSlug of [
      'ai-agent-workflow',
      'programmazione-moderna-vs-tradizionale',
    ]) {
      const baseDir = path.resolve(process.cwd(), 'src/data/best-practices', bpSlug);
      const fm = RoadmapFrontmatterV2Schema.parse(
        matter(fs.readFileSync(path.join(baseDir, `${bpSlug}.md`), 'utf8')).data,
      );
      expect(fm.type).toBe('best-practice');
      expect(fm.group).toBe('Best Practices');
      expect(fm.isNew).toBe(true);

      const tree = RoadmapTreeSchema.parse(
        JSON.parse(fs.readFileSync(path.join(baseDir, `${bpSlug}.json`), 'utf8')),
      );
      expect(tree.sections).toHaveLength(3);
      const topics = tree.sections.flatMap((s) => s.topics);
      expect(topics).toHaveLength(9);

      const content = RoadmapContentMapSchema.parse(
        JSON.parse(fs.readFileSync(path.join(baseDir, 'content.json'), 'utf8')),
      );
      const entries = Object.values(content);
      expect(entries).toHaveLength(9);
      expect(entries.filter((e) => e.diagram).length).toBeGreaterThanOrEqual(1);
      for (const entry of entries) {
        expect(entry.it.body.trim().length).toBeGreaterThanOrEqual(180);
        expect(entry.en.body.trim().length).toBeGreaterThanOrEqual(180);
        expect(entry.it.body.trim().endsWith(':')).toBe(false);
        expect(entry.en.body.trim().endsWith(':')).toBe(false);
      }
    }
  });

  it('ensures every node across all 33 static roadmaps has substantive bilingual IT/EN descriptions (>= 180 chars) and valid IDs', () => {
    const roadmapsDir = path.resolve(process.cwd(), 'src/data/roadmaps');
    const slugs = fs
      .readdirSync(roadmapsDir)
      .filter((d) => fs.statSync(path.join(roadmapsDir, d)).isDirectory())
      .sort();

    expect(slugs).toHaveLength(33);

    let checkedNodes = 0;
    const violations: string[] = [];

    for (const slug of slugs) {
      const tree = RoadmapTreeSchema.parse(
        JSON.parse(
          fs.readFileSync(path.join(roadmapsDir, slug, `${slug}.json`), 'utf8'),
        ),
      );
      const content = RoadmapContentMapSchema.parse(
        JSON.parse(
          fs.readFileSync(path.join(roadmapsDir, slug, 'content.json'), 'utf8'),
        ),
      );

      for (const sec of tree.sections) {
        for (const top of sec.topics) {
          const allNodes = [top, ...(top.children || [])];
          for (const node of allNodes) {
            checkedNodes++;
            const entry = content[node.id];
            if (!entry) {
              violations.push(`${slug}/${node.id}: missing content entry`);
              continue;
            }
            const itBody = entry.it.body.trim();
            const enBody = entry.en.body.trim();
            if (itBody.length < 180) {
              violations.push(`${slug}/${node.id}: IT too short (${itBody.length})`);
            }
            if (enBody.length < 180) {
              violations.push(`${slug}/${node.id}: EN too short (${enBody.length})`);
            }
            if (itBody.endsWith(':') || enBody.endsWith(':')) {
              violations.push(`${slug}/${node.id}: ends with trailing colon`);
            }
          }
        }
      }
    }

    expect(checkedNodes).toBeGreaterThanOrEqual(1000);
    expect(violations).toEqual([]);
  });

  it('computes readable initial viewport for compact vs large roadmaps on desktop and mobile', () => {
    // 1. Compact roadmap fitting comfortably -> mode 'fit', centered
    const compactDesktop = computeInitialFlowViewport({
      bounds: { x: 0, y: 24, width: 780, height: 420 },
      containerWidth: 1200,
      containerHeight: 620,
      isMobile: false,
    });
    expect(compactDesktop.mode).toBe('fit');
    expect(compactDesktop.viewport.zoom).toBeGreaterThanOrEqual(0.8);
    expect(compactDesktop.viewport.zoom).toBeLessThanOrEqual(1.1);

    // 2. Large/tall roadmap on desktop 1366x768 -> mode 'reading', zoom in [0.85, 0.95], top-aligned
    const largeDesktop = computeInitialFlowViewport({
      bounds: { x: 0, y: 24, width: 1200, height: 2600 },
      containerWidth: 1200,
      containerHeight: 600,
      isMobile: false,
      firstNodeBounds: { x: 0, y: 24, width: 368, height: 680 },
    });
    expect(largeDesktop.mode).toBe('reading');
    expect(largeDesktop.viewport.zoom).toBeGreaterThanOrEqual(0.85);
    expect(largeDesktop.viewport.zoom).toBeLessThanOrEqual(0.95);
    expect(largeDesktop.fitZoom).toBeGreaterThanOrEqual(0.15);
    expect(largeDesktop.fitZoom).toBeLessThan(0.5);
    expect(isViewportAlreadyFitted(largeDesktop.viewport.zoom, largeDesktop.fitZoom)).toBe(false);
    expect(isViewportAlreadyFitted(largeDesktop.fitZoom, largeDesktop.fitZoom)).toBe(true);

    // 3. Large roadmap on mobile 390x844 -> mode 'reading', zoom in [0.65, 0.75], Mod. 01 centered
    const largeMobile = computeInitialFlowViewport({
      bounds: { x: 0, y: 24, width: 1200, height: 1400 },
      containerWidth: 358,
      containerHeight: 560,
      isMobile: true,
      firstNodeBounds: { x: 0, y: 24, width: 368, height: 520 },
    });
    expect(largeMobile.mode).toBe('reading');
    expect(largeMobile.viewport.zoom).toBeGreaterThanOrEqual(0.65);
    expect(largeMobile.viewport.zoom).toBeLessThanOrEqual(0.75);
    expect(largeMobile.viewport.x).toBeGreaterThan(0);
    expect(largeMobile.fitZoom).toBeLessThan(0.4);
  });

  it('enforces My Maps access rules for guests vs authenticated users and never exposes SQL table names in UI copy', () => {
    expect(canAccessMyMaps(null)).toBe(false);
    expect(canAccessMyMaps(undefined)).toBe(false);
    expect(canAccessMyMaps({ id: '   ', email: 'a@b.com', displayName: 'Guest' })).toBe(false);
    expect(
      canAccessMyMaps({ id: 'user-123', email: 'simon@simonkola.com', displayName: 'Simon' }),
    ).toBe(true);

    const uiFiles = [
      'src/i18n/ui.ts',
      'src/components/SavedRoadmapViewer.tsx',
      'src/components/Auth/AuthModal.tsx',
      'src/components/Navigation/Navigation.astro',
      'src/components/Generator/RoadmapGenerator.tsx',
      'src/pages/[...lang]/my-roadmap.astro',
    ];
    for (const rel of uiFiles) {
      const text = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      expect(text, `Found SQL table name in UI file ${rel}`).not.toContain('dev_roadmaps_state');
    }
  });
});
