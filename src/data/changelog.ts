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
      it: 'Distacco completo dalle API esterne del progetto originale: nuova struttura dati locale a 3 file per roadmap, integrazione diretta con gli appunti personali IT_notes, supporto bilingue Italiano/Inglese e nuovo studio di creazione manuale, Gemini e Ollama.',
      en: 'Full decoupling from upstream external APIs: unified 3-file roadmap schema, direct IT_notes personal vault integration, native Italian/English bilingual routing, and a new Manual + Gemini + Ollama roadmap builder.',
    },
    highlights: {
      it: [
        'Renderer interattivo proprietario con spina centrale, rami SVG, zoom/pan, drawer Markdown e salvataggio progressi in localStorage.',
        '12 percorsi personali estratti da IT_notes e mappe Mermaid locali + 63 roadmap community arricchite con Wikipedia e Stack Overflow.',
        'Generatore in Home e su /ai con modalità Manuale (no AI), Gemini AI server-side e Ollama locale.',
        'Design OLED #0D0D1F moderno, leggero e fluido con Astro ViewTransitions e zero dipendenze esterne.',
      ],
      en: [
        'Custom interactive renderer with central spine, SVG branches, pan/zoom, Markdown drawer, and localStorage progress tracking.',
        '12 personal paths built from IT_notes & Mermaid maps + 63 community roadmaps enriched with Wikipedia and Stack Overflow.',
        'Custom roadmap builder on Home and /ai supporting Manual (no AI), server-side Gemini AI, and local Ollama.',
        'Modern, lightweight #0D0D1F OLED UI with Astro ViewTransitions and zero external runtime coupling.',
      ],
    },
  },
  {
    version: 'v1.5.0',
    createdAt: '2026-10-18',
    title: {
      it: 'Awwwards Art Direction, Preloader Cinetico & Obsidian Sync',
      en: 'Awwwards Art Direction, Kinetic Preloader & Obsidian Sync',
    },
    description: {
      it: 'Introduzione del Preloader con ciclo tipografico su Orbitron, shader WebGL reattivo al cursore, Art Director Studio HUD e collegamenti alle note IT_notes.',
      en: 'Introduced the Orbitron font-cycling preloader, cursor-reactive WebGL shader, Art Director Studio HUD, and IT_notes links.',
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
