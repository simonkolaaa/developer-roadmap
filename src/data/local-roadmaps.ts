export interface LocalTopic {
  title: string;
  image?: string;
  json?: string;
  description?: string;
}

export interface LocalRoadmap {
  slug: string;
  title: {
    card: string;
    page: string;
  };
  description: string;
  type: 'role' | 'skill' | 'best-practice';
  createdAt: string;
  updatedAt: string;
  order: number;
  topics?: (string | LocalTopic)[];
}

export const LOCAL_ROADMAPS: LocalRoadmap[] = [
  // 01. Fondamenti di Programmazione
  {
    slug: 'fondamenti-programmazione',
    title: {
      card: 'Fondamenti di Programmazione',
      page: 'Fondamenti di Programmazione',
    },
    description: 'Basi della programmazione, algoritmi, strutture dati e complessità computazionale.',
    type: 'role',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 1,
    topics: [
      {
        title: 'Architettura & Fondamenti della Programmazione',
        json: '/roadmaps/local/programming-fundamentals.json',
      },
      {
        title: 'Variabili, Tipi di Dato e Memoria',
        json: '/roadmaps/local/variables-types.json',
      },
      {
        title: 'Strutture di Controllo & Cicli (If, Switch, For, While)',
        json: '/roadmaps/local/control-flow.json',
      },
      {
        title: 'Funzioni, Scope, Call Stack e Ricorsione',
        json: '/roadmaps/local/functions.json',
      },
      {
        title: 'Strutture Dati Lineari e Non-Lineari',
        json: '/roadmaps/local/data-structures.json',
      },
      {
        title: 'Algoritmi di Ricerca, Ordinamento e Complessità (Big-O)',
        json: '/roadmaps/local/algorithms.json',
      },
    ],
  },

  // 02. Programmazione a Oggetti
  {
    slug: 'programmazione-oggetti',
    title: {
      card: 'Programmazione a Oggetti',
      page: 'Programmazione a Oggetti (OOP)',
    },
    description: 'Principi di OOP, classi, incapsulamento, ereditarietà, polimorfismo e Design Patterns.',
    type: 'role',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 2,
    topics: [
      {
        title: 'Classi, Oggetti, Costruttori e Stato',
        json: '/roadmaps/local/oop-classes.json',
      },
      {
        title: 'Incapsulamento, Information Hiding e Visibilità',
        json: '/roadmaps/local/oop-encapsulation.json',
      },
      {
        title: 'Ereditarietà, Classi Astratte e Interfacce',
        json: '/roadmaps/local/oop-inheritance.json',
      },
      {
        title: 'Polimorfismo, Overloading, Overriding e Dynamic Binding',
        json: '/roadmaps/local/oop-polymorphism.json',
      },
      {
        title: 'Principi SOLID, UML e Design Patterns (GoF)',
        json: '/roadmaps/local/software-design.json',
      },
    ],
  },

  // 03. Java
  {
    slug: 'java',
    title: { card: 'Java', page: 'Java Developer Roadmap' },
    description: "Il percorso completo per padroneggiare l'ecosistema Java, JVM e il backend enterprise.",
    type: 'skill',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 3,
    topics: [
      { title: 'Java Core, Collections & Streams API', json: '/roadmaps/local/java.json' },
      { title: 'JVM Internals, ClassLoader & Garbage Collection', json: '/roadmaps/local/java-jvm.json' },
      { title: 'OOP & Design Patterns in Java', json: '/roadmaps/local/software-design.json' },
      { title: 'Persistenza, JDBC, JPA & Database', json: '/roadmaps/local/database.json' },
      { title: 'REST APIs & Enterprise Architecture', json: '/roadmaps/local/web-api.json' },
    ],
  },

  // 04. Python
  {
    slug: 'python',
    title: { card: 'Python', page: 'Python Developer Roadmap' },
    description: 'Dalle basi avanzate del linguaggio alla Data Science, Automazione e Web Backend.',
    type: 'skill',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 4,
    topics: [
      {
        title: 'Python Core, Decorators, Generators & Asyncio',
        json: '/roadmaps/local/python-advanced.json',
      },
      {
        title: 'Web Backend con Flask, Jinja2 & REST API',
        json: '/roadmaps/local/web-flask.json',
      },
      {
        title: 'Data Science, NumPy, Pandas & Machine Learning',
        json: '/roadmaps/local/python-data.json',
      },
      {
        title: 'Automation, CLI Scripting & Web Scraping',
        json: '/roadmaps/local/python-automation.json',
      },
    ],
  },

  // 05. Rust
  {
    slug: 'rust',
    title: { card: 'Rust', page: 'Rust Developer Roadmap' },
    description: 'Il linguaggio moderno per systems programming, performance estreme e memory safety.',
    type: 'skill',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 5,
    topics: [
      {
        title: 'Rust Core, Cargo, Traits & Pattern Matching',
        json: '/roadmaps/local/rust.json',
      },
      {
        title: 'Ownership, Borrowing, Lifetimes & Error Handling',
        json: '/roadmaps/local/rust-ownership.json',
      },
    ],
  },

  // 06. Go
  {
    slug: 'go',
    title: { card: 'Go', page: 'Go Developer Roadmap' },
    description: 'Semplicità, concorrenza nativa con Goroutines e microservizi cloud-native.',
    type: 'skill',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 6,
    topics: [
      { title: 'Go Runtime, Goroutines, Channels & Scheduler', json: '/roadmaps/local/go.json' },
      {
        title: 'Cloud-Native Go, Docker & Kubernetes Operators',
        json: '/roadmaps/local/go-kubernetes.json',
      },
      { title: 'Microservices & High-Performance HTTP APIs', json: '/roadmaps/local/web-api.json' },
    ],
  },

  // 07. JavaScript & React
  {
    slug: 'javascript',
    title: { card: 'JavaScript & React', page: 'Frontend & React Mastery' },
    description: 'Il linguaggio del web: motore V8, TypeScript, React moderno e gestione dello stato.',
    type: 'skill',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 7,
    topics: [
      { title: 'Modern ESNext, Event Loop & TypeScript', json: '/roadmaps/local/js-ts.json' },
      { title: 'React Architecture, Hooks & Rendering Lifecycle', json: '/roadmaps/local/react.json' },
      {
        title: 'State Management (Zustand, Redux, TanStack Query)',
        json: '/roadmaps/local/react-state.json',
      },
      {
        title: 'Frontend Avanzato, SSR & Performance',
        json: '/roadmaps/local/frontend-advanced.json',
      },
    ],
  },

  // 08. Web Architecture & Database
  {
    slug: 'sviluppo-web-database',
    title: { card: 'Web & Database', page: 'System & Database Architecture' },
    description: 'Architetture web distribuite, progettazione SQL/NoSQL, API REST/GraphQL e sicurezza.',
    type: 'role',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 8,
    topics: [
      {
        title: 'Database Relazionali (SQL), Normalizzazione & NoSQL',
        json: '/roadmaps/local/database.json',
      },
      {
        title: 'API Design (REST, GraphQL, gRPC & WebSockets)',
        json: '/roadmaps/local/web-api.json',
      },
      { title: 'Authentication, OAuth2, Sessioni & JWT', json: '/roadmaps/local/web-auth.json' },
      { title: 'Web App Full-Stack con Flask & Template Engine', json: '/roadmaps/local/web-flask.json' },
    ],
  },

  // 09. Frontend Avanzato
  {
    slug: 'frontend-avanzato',
    title: { card: 'Frontend Avanzato', page: 'Frontend Avanzato & Creative Tech' },
    description:
      'Architetture complesse, Microfrontends, Core Web Vitals, Hybrid Rendering e WebGL Shaders.',
    type: 'role',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 9,
    topics: [
      {
        title: 'Microfrontends, Core Web Vitals, SSR & WebGL',
        json: '/roadmaps/local/frontend-advanced.json',
      },
      {
        title: 'React Internals, Fiber & Concurrent Rendering',
        json: '/roadmaps/local/react.json',
      },
      {
        title: 'State Machines & Distributed Client State',
        json: '/roadmaps/local/react-state.json',
      },
      {
        title: 'TypeScript Type-Level Programming',
        json: '/roadmaps/local/js-ts.json',
      },
    ],
  },

  // 10. Backend Node.js
  {
    slug: 'backend-nodejs',
    title: { card: 'Backend Node.js', page: 'Node.js & Distributed Backend Roadmap' },
    description: 'Sviluppo server-side ad alte prestazioni con Node.js, NestJS, Fastify, ORM e Message Queues.',
    type: 'skill',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 10,
    topics: [
      {
        title: 'Node.js Event Loop, NestJS, Prisma & BullMQ',
        json: '/roadmaps/local/backend-nodejs.json',
      },
      {
        title: 'REST / GraphQL API Design & Rate Limiting',
        json: '/roadmaps/local/web-api.json',
      },
      {
        title: 'Database Engineering, Indexing & Redis Caching',
        json: '/roadmaps/local/database.json',
      },
      {
        title: 'JWT, OAuth2, RBAC & Session Hardening',
        json: '/roadmaps/local/web-auth.json',
      },
    ],
  },

  // 11. Cybersecurity
  {
    slug: 'cybersecurity',
    title: { card: 'Cybersecurity', page: 'Cybersecurity & Offensive/Defensive Ops' },
    description: 'Sicurezza delle reti, OWASP Top 10, Crittografia applicata, Penetration Testing e Zero Trust.',
    type: 'role',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 11,
    topics: [
      {
        title: 'Network Security, OWASP Top 10, Crypto & Pentesting',
        json: '/roadmaps/local/cybersecurity.json',
      },
      {
        title: 'Web Authentication, OAuth2, JWT & Session Security',
        json: '/roadmaps/local/web-auth.json',
      },
      {
        title: 'API Hardening, CORS, CSRF & Gateway Protection',
        json: '/roadmaps/local/web-api.json',
      },
    ],
  },

  // 12. Esame di Maturità
  {
    slug: 'maturita',
    title: {
      card: 'Esame di Maturità',
      page: 'Esame di Maturità — Ciclo di Vita Web App',
    },
    description:
      "Ripasso completo e interattivo per l'esame: Architetture Rete, Database, SQL, Python, Flask e Sicurezza.",
    type: 'role',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    order: 12,
    topics: [
      { title: 'Mappa Concettuale Completa — Dalla Rete al Deploy', json: '/roadmaps/local/maturita.json' },
      { title: 'Progettazione Database (E/R, Logica, SQL)', json: '/roadmaps/local/database.json' },
      { title: 'Backend Web con Flask & Jinja2', json: '/roadmaps/local/web-flask.json' },
      { title: 'Sicurezza Web & Autenticazione', json: '/roadmaps/local/web-auth.json' },
    ],
  },
];
