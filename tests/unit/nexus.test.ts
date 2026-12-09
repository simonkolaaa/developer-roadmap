import { describe, expect, it } from 'vitest';
import {
  CustomRoadmapPayloadSchema,
  RoadmapContentMapSchema,
  RoadmapFrontmatterV2Schema,
  RoadmapTreeSchema,
} from '../../src/lib/roadmap-schema';
import {
  parseMermaidDiagram,
  parseNoteMarkdown,
  slugifyId,
} from '../../scripts/lib/personal-parser';
import { localizePath, switchLangPath, t } from '../../src/i18n/ui';
import {
  createBlankCustomRoadmap,
  decodeSharePayload,
  encodeSharePayload,
} from '../../src/lib/custom-roadmaps';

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
