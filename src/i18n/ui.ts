export type Lang = 'it' | 'en';

export const GROUP_LABELS: Record<string, { it: string; en: string }> = {
  'Percorsi Personali': {
    it: 'Percorsi Personali',
    en: 'Personal Paths',
  },
  'Sistemi & Reti': {
    it: 'Sistemi & Reti',
    en: 'Systems & Networking',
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
    it: 'Informatica e Architetture',
    en: 'Computer Science',
  },
  'Machine Learning': {
    it: 'AI e Machine Learning',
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
    it: 'Design e UX',
    en: 'Design & UX',
  },
  DevOps: {
    it: 'DevOps e Cloud',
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
    it: 'Best Practices',
    en: 'Best Practices',
  },
};

export function translateGroup(group: string, lang: Lang): string {
  return GROUP_LABELS[group]?.[lang] ?? group;
}

export function formatDuration(raw: string, lang: Lang): string {
  if (!raw) return '';
  if (lang === 'en') {
    return raw.replace(/\bminutes?\b/i, 'min').trim();
  }
  return raw
    .replace(/\bminutes?\b/i, 'min')
    .replace(/\bhours?\b/i, 'ore')
    .trim();
}

export const UI_DICT = {
  it: {
    // Nav
    'nav.home': 'Home',
    'nav.roadmaps': 'Roadmaps',
    'nav.bestPractices': 'Best Practices',
    'nav.ai': 'Studio AI',
    'nav.myRoadmaps': 'Le Mie Mappe',
    'nav.about': 'Info',
    'nav.getStarted': 'Inizia Ora',
    'nav.changelog': 'Changelog',
    'nav.search': 'Cerca...',

    // Home
    'home.badge': 'Portale di Ingegneria e Apprendimento',
    'home.roleHeading': 'Roadmap per Ruolo',
    'home.skillHeading': 'Roadmap per Competenza',
    'home.bpHeading': 'Best Practices di Ingegneria',
    'home.createCta': 'Crea la tua Roadmap',
    'home.pathsLabel': 'PERCORSI',

    // Roadmaps archive
    'roadmaps.title': 'Archivio Roadmaps',
    'roadmaps.subtitle':
      'Percorsi di studio strutturati, appunti personali curati e guide tecniche interattive con spiegazioni essenziali.',
    'roadmaps.searchPlaceholder': 'Cerca roadmap...',
    'roadmaps.all': 'Tutte le Roadmaps',
    'roadmaps.filterDomain': '// FILTRA PER DOMINIO',
    'roadmaps.categoriesFilters': 'Categorie e Filtri',
    'roadmaps.personal': 'Personale',
    'roadmaps.community': 'Percorso',
    'roadmaps.role': 'Ruolo',
    'roadmaps.skill': 'Skill',
    'roadmaps.bestPractice': 'Best Practice',
    'roadmaps.topics': 'argomenti',
    'roadmaps.empty': 'Nessuna roadmap trovata per questa ricerca.',

    // Roadmap detail & renderer
    'roadmap.home': 'Home',
    'roadmap.archive': 'Archivio',
    'roadmap.projects': 'Progetti',
    'roadmap.progress': 'Progresso',
    'roadmap.done': 'Completato',
    'roadmap.learning': 'In studio',
    'roadmap.skip': 'Salta',
    'roadmap.skipped': 'Saltati',
    'roadmap.resetStatus': 'Resetta',
    'roadmap.optional': 'Opzionale',
    'roadmap.openNote': 'Apri appunto in Obsidian',
    'roadmap.noteLabel': 'Appunto personale',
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
    'roadmap.backToParent': 'Torna a',
    'roadmap.practiceProjects': 'Progetti pratici',
    'roadmap.modulesIndex': 'Moduli',
    'roadmap.fullMap': 'Mappa Intera',
    'roadmap.fitPhase': 'Adatta vista',
    'roadmap.legend': 'Legenda',
    'roadmap.focusStart': 'Focus Modulo 01',
    'roadmap.fullscreen': 'Schermo intero',
    'roadmap.exitFullscreen': 'Esci',
    'roadmap.priorityCore': 'Consigliato / Core',
    'roadmap.priorityStandard': 'Standard',
    'roadmap.priorityAlt': 'Alternativa',
    'roadmap.priorityOptional': 'Opzionale',
    'roadmap.hasDiagram': 'Appunti + Mappa concettuale',
    'roadmap.copyNodeLink': 'Copia link diretto al nodo',
    'roadmap.nodeLinkCopied': 'Link copiato!',
    'roadmap.simonNote': 'Nota di Simon',
    'roadmap.fromMyStudio': 'Dal mio studio · Simon Kola',
    'roadmap.openProjects': 'Esplora progetti',
    'roadmap.expandAll': 'Espandi tutto',
    'roadmap.collapseAll': 'Comprimi tutto',
    'roadmap.loadingContent': 'Caricamento spiegazione...',

    // Generator
    'gen.badge': 'Studio di Creazione · Con o senza AI',
    'gen.title': 'Costruisci la tua Roadmap',
    'gen.subtitle':
      'Progetta un percorso manuale da zero oppure generalo in pochi secondi con Gemini AI.',
    'gen.aiNotice': 'AI Assistant · Verifica sempre i contenuti generati',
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
    'gen.ollamaRefresh': 'Controlla e aggiorna',
    'gen.ollamaHelp':
      'Per usare Ollama in locale avvia il servizio sul tuo PC con CORS abilitato e almeno un modello scaricato.',
    'gen.preview': 'Anteprima Interattiva',

    // My Roadmaps
    'my.title': 'Le Tue Mappe',
    'my.subtitle':
      'Dashboard personale: roadmap create, importate e segnalibri salvati direttamente nel browser.',
    'my.empty': 'Non hai ancora salvato roadmap personalizzate.',
    'my.createFirst': 'Crea la prima roadmap',
    'my.bookmarksTitle': 'Segnalibri Salvati',
    'my.bookmarksEmpty': 'Salva una roadmap o una Best Practice con il segnalibro per ritrovarla qui.',
    'my.delete': 'Elimina',
    'my.open': 'Apri Mappa',

    // Legal
    'legal.privacy': 'Privacy Policy',
    'legal.cookies': 'Cookie Policy',
    'legal.manageCookies': 'Gestisci preferenze cookie',

    // Guided Tour
    'tour.navLabel': 'Avvia tour guidato',
    'tour.footerLabel': 'Tour guidato',
    'tour.pillHome': 'Prima visita? Tour rapido',
    'tour.pillMap': 'Prima volta su una mappa?',
    'tour.start': 'Inizia',
    'tour.dismiss': 'Chiudi suggerimento tour',
    'tour.next': 'Avanti →',
    'tour.prev': '← Indietro',
    'tour.done': 'Fine',
    'tour.dontShowAgain': 'Non mostrare più',
    'tour.welcome.title': 'Benvenuto su Dev.Roadmaps!',
    'tour.welcome.desc':
      'Qui trovi percorsi di studio interattivi costruiti da appunti reali, guide tecniche e uno studio per creare le tue mappe su misura. I tuoi progressi e segnalibri restano salvati in locale nel browser, senza bisogno di account. In 20 secondi ti mostro come orientarti.',
    'tour.welcome.start': 'Inizia →',
    'tour.home.1.title': 'Esplora le Roadmaps',
    'tour.home.1.desc':
      'Scegli tra 17 percorsi personali curati e 12 roadmap core per ruolo o competenza, tutte con appunti integrati.',
    'tour.home.2.title': 'Ricerca rapida ⌘K',
    'tour.home.2.desc':
      'Premi ⌘K / Ctrl+K oppure questo pulsante per saltare subito a qualsiasi roadmap o Best Practice.',
    'tour.home.3.title': 'Studio AI & Manuale',
    'tour.home.3.desc':
      'Crea mappe personalizzate a mano oppure con Gemini AI (e Ollama locale sotto Opzioni avanzate).',
    'tour.home.4.title': 'Le Mie Mappe',
    'tour.home.4.desc':
      'Qui ritrovi segnalibri, mappe create o importate in JSON e progressi salvati in locale nel browser.',
    'tour.map.1.title': 'Fasi & Mappa Intera',
    'tour.map.1.desc':
      'Studia una fase alla volta (3 moduli leggibili) oppure apri Mappa Intera per vedere il percorso completo con minimappa.',
    'tour.map.2.title': 'Apri un argomento',
    'tour.map.2.desc':
      'Clicca su qualsiasi nodo per aprire la scheda interattiva con spiegazione, note personali, mappa concettuale e stato di studio.',
    'tour.map.3.title': 'Vista Mappa / Vista Lista',
    'tour.map.3.desc':
      'Passa quando vuoi dal grafo interattivo alla lista strutturata, ideale da tastiera e smartphone.',

    // Footer & misc
    'footer.tagline':
      'Piattaforma indipendente di percorsi ingegneristici, appunti personali curati e generatori di roadmap.',
    'notFound.title': 'Pagina non trovata',
    'notFound.desc': 'Il nodo o la roadmap richiesta non esiste nell’archivio.',
    'notFound.back': 'Torna alla Home',
  },
  en: {
    // Nav
    'nav.home': 'Home',
    'nav.roadmaps': 'Roadmaps',
    'nav.bestPractices': 'Best Practices',
    'nav.ai': 'Studio AI',
    'nav.myRoadmaps': 'My Maps',
    'nav.about': 'About',
    'nav.getStarted': 'Get Started',
    'nav.changelog': 'Changelog',
    'nav.search': 'Search...',

    // Home
    'home.badge': 'Engineering & Learning Portal',
    'home.roleHeading': 'Role-based Roadmaps',
    'home.skillHeading': 'Skill-based Roadmaps',
    'home.bpHeading': 'Engineering Best Practices',
    'home.createCta': 'Build Your Roadmap',
    'home.pathsLabel': 'PATHS',

    // Roadmaps archive
    'roadmaps.title': 'Roadmaps Archive',
    'roadmaps.subtitle':
      'Structured learning paths, curated personal notes, and interactive technical guides with clear explanations.',
    'roadmaps.searchPlaceholder': 'Search roadmaps...',
    'roadmaps.all': 'All Roadmaps',
    'roadmaps.filterDomain': '// FILTER BY DOMAIN',
    'roadmaps.categoriesFilters': 'Categories & Filters',
    'roadmaps.personal': 'Personal',
    'roadmaps.community': 'Track',
    'roadmaps.role': 'Role',
    'roadmaps.skill': 'Skill',
    'roadmaps.bestPractice': 'Best Practice',
    'roadmaps.topics': 'topics',
    'roadmaps.empty': 'No roadmaps match your search.',

    // Roadmap detail & renderer
    'roadmap.home': 'Home',
    'roadmap.archive': 'Archive',
    'roadmap.projects': 'Projects',
    'roadmap.progress': 'Progress',
    'roadmap.done': 'Done',
    'roadmap.learning': 'Learning',
    'roadmap.skip': 'Skip',
    'roadmap.skipped': 'Skipped',
    'roadmap.resetStatus': 'Reset',
    'roadmap.optional': 'Optional',
    'roadmap.openNote': 'Open note in Obsidian',
    'roadmap.noteLabel': 'Personal note',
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
    'roadmap.graphView': 'Map View',
    'roadmap.clickHint': 'Click any node to read the explanation and track your progress.',
    'roadmap.subtopics': 'Sub-topics',
    'roadmap.fullTopicPage': 'Open dedicated page',
    'roadmap.backToRoadmap': 'Back to roadmap',
    'roadmap.backToParent': 'Back to',
    'roadmap.practiceProjects': 'Practice Projects',
    'roadmap.modulesIndex': 'Modules',
    'roadmap.fullMap': 'Full Map',
    'roadmap.fitPhase': 'Fit view',
    'roadmap.legend': 'Legend',
    'roadmap.focusStart': 'Focus Module 01',
    'roadmap.fullscreen': 'Fullscreen',
    'roadmap.exitFullscreen': 'Exit',
    'roadmap.priorityCore': 'Recommended / Core',
    'roadmap.priorityStandard': 'Standard',
    'roadmap.priorityAlt': 'Alternative',
    'roadmap.priorityOptional': 'Optional',
    'roadmap.hasDiagram': 'In-depth Notes + Concept Map',
    'roadmap.copyNodeLink': 'Copy direct node link',
    'roadmap.nodeLinkCopied': 'Link copied!',
    'roadmap.simonNote': 'Simon’s Note',
    'roadmap.fromMyStudio': 'From my studio · Simon Kola',
    'roadmap.openProjects': 'Explore projects',
    'roadmap.expandAll': 'Expand all',
    'roadmap.collapseAll': 'Collapse all',
    'roadmap.loadingContent': 'Loading explanation...',

    // Generator
    'gen.badge': 'Roadmap Studio · With or without AI',
    'gen.title': 'Build Your Custom Roadmap',
    'gen.subtitle':
      'Craft a manual path from scratch or synthesize one in seconds with Gemini AI.',
    'gen.aiNotice': 'AI Assistant · Always verify generated content',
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
    'gen.ollamaRefresh': 'Check & refresh',
    'gen.ollamaHelp':
      'To use local Ollama, run the service on your PC with CORS enabled and at least one model pulled.',
    'gen.preview': 'Interactive Preview',

    // My Roadmaps
    'my.title': 'Your Custom Maps',
    'my.subtitle':
      'Personal dashboard: created maps, imported JSON, and saved bookmarks stored locally in your browser.',
    'my.empty': 'You have not saved any custom roadmaps yet.',
    'my.createFirst': 'Create your first roadmap',
    'my.bookmarksTitle': 'Saved Bookmarks',
    'my.bookmarksEmpty': 'Bookmark any roadmap or Best Practice to quickly find it here.',
    'my.delete': 'Delete',
    'my.open': 'Open Map',

    // Legal
    'legal.privacy': 'Privacy Policy',
    'legal.cookies': 'Cookie Policy',
    'legal.manageCookies': 'Manage cookie preferences',

    // Guided Tour
    'tour.navLabel': 'Start guided tour',
    'tour.footerLabel': 'Guided tour',
    'tour.pillHome': 'First time here? Quick tour',
    'tour.pillMap': 'New to the map view?',
    'tour.start': 'Start',
    'tour.dismiss': 'Dismiss tour prompt',
    'tour.next': 'Next →',
    'tour.prev': '← Back',
    'tour.done': 'Done',
    'tour.dontShowAgain': "Don't show again",
    'tour.welcome.title': 'Welcome to Dev.Roadmaps!',
    'tour.welcome.desc':
      'Explore interactive learning paths built from real engineering notes, technical checklists, and a studio to create custom maps. Your progress and bookmarks stay saved locally in your browser with no account required. Here is a quick 20-second tour.',
    'tour.welcome.start': 'Start →',
    'tour.home.1.title': 'Explore Roadmaps',
    'tour.home.1.desc':
      'Browse 17 curated personal paths and 12 core engineering roadmaps by role or skill, all with integrated notes.',
    'tour.home.2.title': 'Quick Search ⌘K',
    'tour.home.2.desc':
      'Press ⌘K / Ctrl+K or click here to jump directly to any roadmap or Best Practice.',
    'tour.home.3.title': 'AI & Manual Studio',
    'tour.home.3.desc':
      'Build custom paths manually or generate bilingual maps with Gemini AI (plus local Ollama under Advanced options).',
    'tour.home.4.title': 'My Maps',
    'tour.home.4.desc':
      'All your bookmarks, custom or imported JSON maps, and study progress stay locally in your browser.',
    'tour.map.1.title': 'Phases & Full Map',
    'tour.map.1.desc':
      'Focus on one phase at a time (3 clear modules) or switch to Full Map to see the whole track with minimap.',
    'tour.map.2.title': 'Open any topic',
    'tour.map.2.desc':
      'Click a node to open the interactive modal with explanations, curated notes, concept map, and progress controls.',
    'tour.map.3.title': 'Map / List Views',
    'tour.map.3.desc':
      'Switch anytime between the interactive graph and the clean structured list — great on mobile too.',

    // Footer & misc
    'footer.tagline':
      'Independent platform of engineering roadmaps, curated personal notes, and custom roadmap builders.',
    'notFound.title': 'Page Not Found',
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
