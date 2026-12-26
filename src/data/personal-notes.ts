import type { LocalizedText } from '../lib/roadmap-schema';

/**
 * Curated bilingual study notes ("Nota di Simon" on the map, "Dal mio studio" in the drawer).
 * Explicit section.personalNote / entry.personalTip in JSON always take priority over these defaults.
 */
const SECTION_PERSONAL_NOTES: Record<string, Record<number, LocalizedText>> = {
  'fondamenti-programmazione': {
    0: {
      it: 'Non avere fretta di memorizzare la sintassi: padroneggia logica, variabili e call stack su carta, il resto diventa automatico in qualsiasi linguaggio.',
      en: 'Do not rush memorizing syntax: master logic, variables, and call stack on paper first — every other language becomes natural afterward.',
    },
    2: {
      it: 'Qui è dove molti si bloccano: prima di passare a OOP, scrivi almeno 2 mini-script usando funzioni pure e cicli senza aiuti AI.',
      en: 'This is where most learners stall: before jumping to OOP, build 2 small scripts using pure functions and loops without AI.',
    },
  },
  'programmazione-oggetti': {
    0: {
      it: 'Sostantivi → Classi, attributi → colonne/campi, verbi → metodi. Disegna sempre il diagramma UML/ER prima di aprire l’editor.',
      en: 'Nouns → Classes, attributes → fields, verbs → methods. Always sketch the UML/ER diagram before opening your editor.',
    },
    2: {
      it: 'Usa la composizione (HAS-A) per default e l’ereditarietà (IS-A) solo quando la relazione è davvero gerarchica.',
      en: 'Favor composition (HAS-A) by default and reserve inheritance (IS-A) strictly for genuine hierarchies.',
    },
  },
  'sviluppo-web-database': {
    0: {
      it: 'Il segreto per SQL pulito: ogni volta che leggi "per ogni..." pensa a GROUP BY; per "senza..." usa LEFT JOIN ... WHERE FK IS NULL.',
      en: 'SQL shortcut: whenever a spec says "for each..." think GROUP BY; for "without..." use LEFT JOIN ... WHERE FK IS NULL.',
    },
    2: {
      it: 'Tieni tutte le query dentro i repository e mai nelle route: ti salva ore di debug quando lo schema cambia.',
      en: 'Keep every SQL query inside repositories, never in route handlers — it saves hours when the schema evolves.',
    },
  },
  maturita: {
    0: {
      it: 'Parti sempre da un caso d’uso chiaro: Rete → ER → SQL → API/Flask → Deploy sicuro con .env. Collega ogni risposta orale a un progetto reale.',
      en: 'Always connect the full chain: Network → ER → SQL → API/Flask → Secure .env Deploy. Tie every oral answer to a real project.',
    },
    2: {
      it: 'Ricorda: su SQL Injection cita sempre le query parametrizzate (?), mai concatenazione di stringhe!',
      en: 'Always highlight parameterized queries (?) to prevent SQL Injection — never concatenate user input.',
    },
  },
  frontend: {
    0: {
      it: 'Padroneggia HTML semantico, Flexbox/Grid e accessibilità da tastiera prima di rincorrere l’ultimo framework JavaScript.',
      en: 'Master semantic HTML, Flexbox/Grid, and keyboard accessibility before chasing the latest JavaScript framework.',
    },
  },
  backend: {
    0: {
      it: 'Impara bene HTTP, indici di database e autenticazione sicura (cookie HttpOnly / hashing password) prima dei microservizi.',
      en: 'Get rock-solid on HTTP, database indexes, and secure auth (HttpOnly cookies / password hashing) before microservices.',
    },
  },
  python: {
    0: {
      it: 'Usa sempre virtual environment (.venv), type hints e pytest fin dal primo progetto: fa subito la differenza in un colloquio.',
      en: 'Always start projects with a virtual env (.venv), type hints, and pytest — it immediately stands out in reviews.',
    },
  },
  rust: {
    0: {
      it: 'Non combattere contro il borrow checker: quando dà errore, ti sta mostrando un bug di lifetime che in C++ avrebbe colpito in produzione.',
      en: 'Don’t fight the borrow checker: every error is a lifetime bug that would have hit production in C++.',
    },
  },
  cybersecurity: {
    0: {
      it: 'La sicurezza si costruisce capendo come funzionano davvero reti, sessioni e permessi: prova sempre in lab isolati come Docker.',
      en: 'Security starts from truly understanding networks, sessions, and permissions — always practice inside isolated Docker labs.',
    },
  },
  devops: {
    0: {
      it: 'Scrivi un Dockerfile pulito e un docker-compose.yml riproducibile prima di passare a Kubernetes.',
      en: 'Nail clean Dockerfiles and reproducible docker-compose.yml setups before jumping into Kubernetes.',
    },
  },
};

const TOPIC_PERSONAL_TIPS: Record<string, Record<string, LocalizedText>> = {
  maturita: {
    '3-interazione-dati-si': {
      it: 'Errore tipico all’esame: confondere XSS e SQL Injection. La prima colpisce il browser (escape output), la seconda il database (query parametrizzate).',
      en: 'Classic exam trap: mixing up XSS and SQL Injection. XSS targets the browser (output escaping); SQLi targets the DB (parameterized queries).',
    },
  },
  frontend: {
    html: {
      it: 'Controlla sempre gerarchia H1→H2, `aria-label` sui bottoni solo icona e focus visibile da tastiera.',
      en: 'Always check heading order H1→H2, `aria-label` on icon-only buttons, and visible keyboard focus.',
    },
  },
};

const DEFAULT_ROADMAP_TIPS: Record<string, LocalizedText> = {
  'fondamenti-programmazione': {
    it: 'Prova a spiegare questo concetto a voce alta in 2 frasi e scrivi subito un piccolo esempio eseguibile.',
    en: 'Explain this concept aloud in 2 sentences, then write a tiny runnable example right away.',
  },
  'programmazione-oggetti': {
    it: 'Chiediti sempre quale responsabilità appartiene a questa classe e cosa succede se devi estenderla tra 6 mesi.',
    en: 'Always ask which responsibility belongs in this class and what happens when you extend it in 6 months.',
  },
  'sviluppo-web-database': {
    it: 'Prima di scrivere codice, verifica PK, FK e dove validare l’input lato server.',
    en: 'Before writing code, verify PK, FK, and where you validate input server-side.',
  },
  maturita: {
    it: 'Prepara un esempio concreto dai tuoi progetti scolastici da citare durante il colloquio.',
    en: 'Prepare one concrete example from your projects to cite during the exam interview.',
  },
};

export function getSectionPersonalNote(
  slug: string,
  sectionIndex: number,
  explicitNote?: LocalizedText,
): LocalizedText | undefined {
  if (explicitNote) return explicitNote;
  const normalizedSlug = slug.replace(/^bp-/, '');
  return SECTION_PERSONAL_NOTES[normalizedSlug]?.[sectionIndex];
}

export function getTopicPersonalTip(
  slug: string,
  topicId: string,
  explicitTip?: LocalizedText,
): LocalizedText | undefined {
  if (explicitTip) return explicitTip;
  const normalizedSlug = slug.replace(/^bp-/, '');
  return (
    TOPIC_PERSONAL_TIPS[normalizedSlug]?.[topicId] ??
    DEFAULT_ROADMAP_TIPS[normalizedSlug]
  );
}
