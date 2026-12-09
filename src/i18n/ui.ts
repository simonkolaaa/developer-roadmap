export type Lang = 'it' | 'en';

export const GROUP_LABELS: Record<string, { it: string; en: string }> = {
  'Percorsi Personali': {
    it: 'Percorsi Personali',
    en: 'Personal Paths',
  },
  'Web Development': {
    it: 'Sviluppo Web',
    en: 'Web Development',
  },
  'Languages / Platforms': {
    it: 'Linguaggi e Piattaforme',
    en: 'Languages / Platforms',
  },
  Frameworks: {
    it: 'Framework',
    en: 'Frameworks',
  },
  'Mobile Development': {
    it: 'Sviluppo Mobile',
    en: 'Mobile Development',
  },
  Databases: {
    it: 'Database',
    en: 'Databases',
  },
  'Computer Science': {
    it: 'Informatica & Architetture',
    en: 'Computer Science',
  },
  'Machine Learning': {
    it: 'AI & Machine Learning',
    en: 'AI & Machine Learning',
  },
  Management: {
    it: 'Management',
    en: 'Management',
  },
  'Game Development': {
    it: 'Game Development',
    en: 'Game Development',
  },
  Design: {
    it: 'Design & UX',
    en: 'Design & UX',
  },
  DevOps: {
    it: 'DevOps & Cloud',
    en: 'DevOps & Cloud',
  },
  Blockchain: {
    it: 'Blockchain',
    en: 'Blockchain',
  },
  'Cyber Security': {
    it: 'Cybersecurity',
    en: 'Cyber Security',
  },
  'Best Practices': {
    it: 'Best Practice',
    en: 'Best Practices',
  },
};

export function translateGroup(group: string, lang: Lang): string {
  return GROUP_LABELS[group]?.[lang] ?? group;
}

export const UI_DICT = {
  it: {
    // Nav
    'nav.home': 'Home',
    'nav.roadmaps': 'Roadmaps',
    'nav.bestPractices': 'Best Practices',
    'nav.videos': 'Video',
    'nav.ai': 'Crea / AI',
    'nav.myRoadmaps': 'Le Mie Mappe',
    'nav.about': 'Info',
    'nav.getStarted': 'Inizia Ora',
    'nav.changelog': 'Changelog',
    'nav.search': 'Cerca...',

    // Home
    'home.badge': 'ECOSISTEMA INDIPENDENTE // MAPPE INTERATTIVE',
    'home.roleHeading': 'Roadmap per Ruolo',
    'home.skillHeading': 'Roadmap per Competenza',
    'home.bpHeading': 'Engineering Best Practices',
    'home.videosHeading': 'Masterclass & Video Tecnici',
    'home.createCta': 'Crea la tua Roadmap',

    // Roadmaps archive
    'roadmaps.title': 'Archivio Roadmaps',
    'roadmaps.subtitle':
      'Percorsi di studio strutturati, mappe personali da IT_notes e guide tecniche interattive con spiegazioni essenziali.',
    'roadmaps.searchPlaceholder': 'Cerca roadmap...',
    'roadmaps.all': 'Tutte le Roadmaps',
    'roadmaps.filterDomain': '// FILTRA PER DOMINIO',
    'roadmaps.categoriesFilters': 'Categorie & Filtri',
    'roadmaps.personal': 'Personale',
    'roadmaps.community': 'Community',
    'roadmaps.role': 'Ruolo',
    'roadmaps.skill': 'Skill',
    'roadmaps.bestPractice': 'Best Practice',
    'roadmaps.empty': 'Nessuna roadmap trovata per questa ricerca.',

    // Roadmap detail & renderer
    'roadmap.home': 'HOME',
    'roadmap.archive': 'ARCHIVIO',
    'roadmap.projects': 'Progetti',
    'roadmap.progress': 'Progresso',
    'roadmap.done': 'Completato',
    'roadmap.learning': 'In studio',
    'roadmap.skip': 'Salta',
    'roadmap.resetStatus': 'Resetta',
    'roadmap.optional': 'Opzionale',
    'roadmap.openNote': 'Apri appunto in Obsidian',
    'roadmap.noteLabel': 'Appunto IT_notes',
    'roadmap.resources': 'Risorse e Approfondimenti',
    'roadmap.kind.doc': 'Documentazione',
    'roadmap.kind.wiki': 'Wikipedia',
    'roadmap.kind.forum': 'Forum / Stack Overflow',
    'roadmap.kind.video': 'Video',
    'roadmap.diagram': 'Mappa Concettuale',
    'roadmap.faqs': 'Domande Frequenti',
    'roadmap.related': 'Percorsi Correlati',
    'roadmap.zoomIn': 'Ingrandisci',
    'roadmap.zoomOut': 'Riduci',
    'roadmap.zoomReset': 'Adatta vista',
    'roadmap.listView': 'Vista Lista',
    'roadmap.graphView': 'Vista Mappa',
    'roadmap.clickHint': 'Clicca su un nodo per leggere la spiegazione e salvare il progresso.',
    'roadmap.subtopics': 'Sotto-argomenti',
    'roadmap.fullTopicPage': 'Apri scheda dedicata',
    'roadmap.backToRoadmap': 'Torna alla roadmap',

    // Generator
    'gen.badge': 'STUDIO DI CREAZIONE // CON O SENZA AI',
    'gen.title': 'Costruisci la tua Roadmap',
    'gen.subtitle':
      'Progetta un percorso manuale da zero, sintetizzalo online con Gemini AI oppure genera in locale con Ollama.',
    'gen.tab.manual': 'Manuale (No AI)',
    'gen.tab.gemini': 'Gemini AI',
    'gen.tab.ollama': 'Ollama (Locale)',
    'gen.topicLabel': 'Argomento o ruolo (es. Rust Backend, DevSecOps, Three.js)',
    'gen.topicPlaceholder': 'Scrivi cosa vuoi imparare...',
    'gen.levelLabel': 'Livello',
    'gen.level.beginner': 'Principiante',
    'gen.level.intermediate': 'Intermedio',
    'gen.level.advanced': 'Avanzato',
    'gen.generate': 'Genera Roadmap',
    'gen.generating': 'Sintesi in corso...',
    'gen.save': 'Salva in Le Mie Mappe',
    'gen.saved': 'Salvata!',
    'gen.exportJson': 'Esporta JSON',
    'gen.importJson': 'Importa JSON',
    'gen.shareLink': 'Copia Link Condivisibile',
    'gen.linkCopied': 'Link copiato!',
    'gen.addSection': 'Aggiungi Sezione',
    'gen.addTopic': 'Aggiungi Nodo',
    'gen.cloneTemplate': 'Duplica da modello',
    'gen.blankTemplate': 'Parti da zero',
    'gen.ollamaUrl': 'Endpoint Ollama',
    'gen.ollamaModel': 'Modello Ollama',
    'gen.ollamaRefresh': 'Aggiorna modelli',
    'gen.ollamaHelp':
      'Assicurati che Ollama sia avviato sul tuo PC con CORS abilitato (OLLAMA_ORIGINS=* ollama serve) e almeno un modello installato (es. ollama pull qwen2.5:7b). Funziona solo in locale sul tuo dispositivo.',
    'gen.preview': 'Anteprima Interattiva',

    // My Roadmaps
    'my.title': 'Le Tue Roadmap Personalizzate',
    'my.subtitle':
      'Salvate localmente nel tuo browser, esportabili in JSON o condivisibili tramite URL.',
    'my.empty': 'Non hai ancora salvato roadmap personalizzate.',
    'my.createFirst': 'Crea la prima roadmap',
    'my.delete': 'Elimina',
    'my.open': 'Apri Mappa',

    // Footer & misc
    'footer.tagline':
      'Ecosistema indipendente e open-source di percorsi ingegneristici, appunti personali e generatori AI.',
    'notFound.title': '404 — Pagina non trovata',
    'notFound.desc': 'Il nodo o la roadmap richiesta non esiste nell’archivio.',
    'notFound.back': 'Torna alla Home',
  },
  en: {
    // Nav
    'nav.home': 'Home',
    'nav.roadmaps': 'Roadmaps',
    'nav.bestPractices': 'Best Practices',
    'nav.videos': 'Videos',
    'nav.ai': 'Build / AI',
    'nav.myRoadmaps': 'My Maps',
    'nav.about': 'About',
    'nav.getStarted': 'Get Started',
    'nav.changelog': 'Changelog',
    'nav.search': 'Search...',

    // Home
    'home.badge': 'INDEPENDENT ECOSYSTEM // INTERACTIVE BLUEPRINTS',
    'home.roleHeading': 'Role-based Roadmaps',
    'home.skillHeading': 'Skill-based Roadmaps',
    'home.bpHeading': 'Engineering Best Practices',
    'home.videosHeading': 'Masterclasses & Technical Videos',
    'home.createCta': 'Build Your Roadmap',

    // Roadmaps archive
    'roadmaps.title': 'Roadmaps Archive',
    'roadmaps.subtitle':
      'Structured learning paths, personal IT_notes blueprints, and interactive technical guides with clear explanations.',
    'roadmaps.searchPlaceholder': 'Search roadmaps...',
    'roadmaps.all': 'All Roadmaps',
    'roadmaps.filterDomain': '// FILTER BY DOMAIN',
    'roadmaps.categoriesFilters': 'Categories & Filters',
    'roadmaps.personal': 'Personal',
    'roadmaps.community': 'Community',
    'roadmaps.role': 'Role',
    'roadmaps.skill': 'Skill',
    'roadmaps.bestPractice': 'Best Practice',
    'roadmaps.empty': 'No roadmaps match your search.',

    // Roadmap detail & renderer
    'roadmap.home': 'HOME',
    'roadmap.archive': 'ARCHIVE',
    'roadmap.projects': 'Projects',
    'roadmap.progress': 'Progress',
    'roadmap.done': 'Done',
    'roadmap.learning': 'Learning',
    'roadmap.skip': 'Skip',
    'roadmap.resetStatus': 'Reset',
    'roadmap.optional': 'Optional',
    'roadmap.openNote': 'Open note in Obsidian',
    'roadmap.noteLabel': 'IT_notes File',
    'roadmap.resources': 'Resources & Further Reading',
    'roadmap.kind.doc': 'Documentation',
    'roadmap.kind.wiki': 'Wikipedia',
    'roadmap.kind.forum': 'Forum / Stack Overflow',
    'roadmap.kind.video': 'Video',
    'roadmap.diagram': 'Concept Map',
    'roadmap.faqs': 'Frequently Asked Questions',
    'roadmap.related': 'Related Roadmaps',
    'roadmap.zoomIn': 'Zoom in',
    'roadmap.zoomOut': 'Zoom out',
    'roadmap.zoomReset': 'Reset view',
    'roadmap.listView': 'List View',
    'roadmap.graphView': 'Graph View',
    'roadmap.clickHint': 'Click any node to read the explanation and track your progress.',
    'roadmap.subtopics': 'Sub-topics',
    'roadmap.fullTopicPage': 'Open dedicated page',
    'roadmap.backToRoadmap': 'Back to roadmap',

    // Generator
    'gen.badge': 'ROADMAP STUDIO // WITH OR WITHOUT AI',
    'gen.title': 'Build Your Custom Roadmap',
    'gen.subtitle':
      'Craft a manual path from scratch, synthesize online with Gemini AI, or generate locally via Ollama.',
    'gen.tab.manual': 'Manual (No AI)',
    'gen.tab.gemini': 'Gemini AI',
    'gen.tab.ollama': 'Ollama (Local)',
    'gen.topicLabel': 'Topic or role (e.g. Rust Backend, DevSecOps, Three.js)',
    'gen.topicPlaceholder': 'Describe what you want to learn...',
    'gen.levelLabel': 'Level',
    'gen.level.beginner': 'Beginner',
    'gen.level.intermediate': 'Intermediate',
    'gen.level.advanced': 'Advanced',
    'gen.generate': 'Generate Roadmap',
    'gen.generating': 'Synthesizing...',
    'gen.save': 'Save to My Maps',
    'gen.saved': 'Saved!',
    'gen.exportJson': 'Export JSON',
    'gen.importJson': 'Import JSON',
    'gen.shareLink': 'Copy Share Link',
    'gen.linkCopied': 'Link copied!',
    'gen.addSection': 'Add Section',
    'gen.addTopic': 'Add Node',
    'gen.cloneTemplate': 'Clone from existing',
    'gen.blankTemplate': 'Start blank',
    'gen.ollamaUrl': 'Ollama Endpoint',
    'gen.ollamaModel': 'Ollama Model',
    'gen.ollamaRefresh': 'Refresh models',
    'gen.ollamaHelp':
      'Make sure Ollama is running on your PC with CORS enabled (OLLAMA_ORIGINS=* ollama serve) and at least one model pulled (e.g. ollama pull qwen2.5:7b). Runs strictly locally on your machine.',
    'gen.preview': 'Interactive Preview',

    // My Roadmaps
    'my.title': 'Your Custom Roadmaps',
    'my.subtitle':
      'Stored locally in your browser, exportable as JSON or shareable via URL.',
    'my.empty': 'You have not saved any custom roadmaps yet.',
    'my.createFirst': 'Create your first roadmap',
    'my.delete': 'Delete',
    'my.open': 'Open Map',

    // Footer & misc
    'footer.tagline':
      'Independent open-source ecosystem of engineering blueprints, personal notes, and AI roadmap generators.',
    'notFound.title': '404 — Page Not Found',
    'notFound.desc': 'The requested node or roadmap does not exist in the archive.',
    'notFound.back': 'Back to Home',
  },
} as const;

export type UiKey = keyof typeof UI_DICT.it;

export function t(lang: Lang, key: UiKey): string {
  return UI_DICT[lang]?.[key] ?? UI_DICT.it[key] ?? key;
}

export function localizePath(path: string, lang: Lang): string {
  if (!path) return lang === 'en' ? '/en' : '/';
  if (/^https?:\/\//i.test(path) || path.startsWith('mailto:') || path.startsWith('#')) {
    return path;
  }

  const normalized = path.startsWith('/') ? path : `/${path}`;
  // Strip existing /en prefix first
  const clean =
    normalized === '/en'
      ? '/'
      : normalized.startsWith('/en/')
        ? normalized.slice(3) || '/'
        : normalized;

  if (lang === 'en') {
    return clean === '/' ? '/en' : `/en${clean}`;
  }
  return clean;
}

export function switchLangPath(currentPath: string, targetLang: Lang): string {
  return localizePath(currentPath, targetLang);
}
