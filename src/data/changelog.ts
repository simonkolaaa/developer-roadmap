export interface ChangelogItem {
  version: string;
  createdAt: string;
  title: { it: string; en: string };
  description: { it: string; en: string };
  highlights: { it: string[]; en: string[] };
}

export const CHANGELOG_ITEMS: ChangelogItem[] = [
  {
    version: 'v2.0.0',
    createdAt: '2026-12-09',
    title: {
      it: 'Dev.Roadmaps v2 — Ecosistema Indipendente, IT/EN & Generatore Dual-AI',
      en: 'Dev.Roadmaps v2 — Independent Ecosystem, IT/EN & Dual-AI Generator',
    },
    description: {
      it: 'Distacco completo dalle API esterne del progetto originale: nuova struttura dati locale a 3 file per roadmap, appunti personali curati, supporto bilingue Italiano/Inglese e nuovo studio di creazione manuale, Gemini e Ollama.',
      en: 'Full decoupling from upstream external APIs: unified 3-file roadmap schema, curated personal notes, native Italian/English bilingual routing, and a new Manual + Gemini + Ollama roadmap builder.',
    },
    highlights: {
      it: [
        'Renderer interattivo proprietario con spina centrale, rami SVG, zoom/pan, drawer Markdown e salvataggio progressi in localStorage.',
        '12 percorsi personali curati con mappe Mermaid locali + 63 roadmap tecniche arricchite con Wikipedia e Stack Overflow.',
        'Generatore in Home (Manuale/Gemini) e su /ai (Manuale/Gemini/Ollama locale).',
        'Design OLED #090A14 moderno, responsive mobile-first e conforme GDPR/ePrivacy con font self-hosted.',
      ],
      en: [
        'Custom interactive renderer with central spine, SVG branches, pan/zoom, Markdown drawer, and localStorage progress tracking.',
        '12 curated personal paths with local Mermaid maps + 63 technical roadmaps enriched with Wikipedia and Stack Overflow.',
        'Custom roadmap builder on Home (Manual/Gemini) and /ai (Manual/Gemini/local Ollama).',
        'Modern #090A14 OLED mobile-first UI, GDPR/ePrivacy compliant with self-hosted fonts.',
      ],
    },
  },
  {
    version: 'v1.5.0',
    createdAt: '2026-10-18',
    title: {
      it: 'Preloader Cinetico & Appunti Personali',
      en: 'Kinetic Preloader & Personal Notes',
    },
    description: {
      it: 'Introduzione del Preloader con ciclo tipografico su Orbitron e integrazione opzionale con appunti personali in Markdown.',
      en: 'Introduced the Orbitron font-cycling preloader and optional integration with personal Markdown notes.',
    },
    highlights: {
      it: [
        'Shader GLSL FBM con dispersione cromatica controllabile live.',
        'Modulo Esame di Maturità con mappa concettuale dalla Rete al Deploy.',
      ],
      en: [
        'GLSL FBM shader with live controllable chromatic dispersion.',
        'State Exam full-stack review blueprint from Networking to Deploy.',
      ],
    },
  },
];
