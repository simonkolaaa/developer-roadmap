# Dev.Roadmaps — Simon Kola

Piattaforma bilingue (Italiano / Inglese) focalizzata su **13 roadmap personali curate + 12 percorsi Core selezionati + 5 Best Practices**, progettata con estetica OLED `#090A14` (`#8B5CF6` Viola / `#22D3EE` Ciano), **Mappe 2D a Fasi e Regioni (`@xyflow/react`)**, **WebGL nativo leggero nella Hero**, **mobile/tablet-first** e conformità **GDPR / EU AI Act**.

Demo / Sito: **[my-dev-roadmap.vercel.app](https://my-dev-roadmap.vercel.app)** · Licenza: [MIT](license)

## Com'è fatto

```text
[Appunti Personali + Catalogo 25 mappe] --(scripts/build-catalog-index.ts)--> [src/data/catalog-index.json]
                                                                                       |
[Browser (IT o /en)] <--(Astro 5 Hybrid Static + ClientRouter + Vercel)--+
        |
        +--> [HeroWebGLCanvas (~110 righe WebGL nativo, pausa fuori viewport, DPR <= 1.5)]
        +--> [RoadmapFlowCanvas (@xyflow/react: Stage Bar Fasi + Regioni 2D orizzontali)]
        +--> [Deep-link ?topic=<id> nel Drawer + Lazy fetch ?contentOnly=1&lang=it|en + React.lazy Mermaid]
        +--> [Studio /ai: Manuale | Gemini AI (rate-limited) | Opzioni avanzate: Ollama locale]
```

### Punti chiave
- **Catalogo snello e curato**: **25 roadmap** (**13 personali**, guidate da **`come-iniziare-un-progetto`**, + **12 Core** non duplicate: Frontend, Backend, Full-Stack, AI Engineer, System Design, API Design, SQL, DevOps, Linux, Git & GitHub, TypeScript, Software Architect), **5 Best Practices** e progetti pratici collegati. I link video YouTube più utili sono integrati direttamente nelle risorse dei nodi rilevanti (rimossa la vecchia sezione `/videos`).
- **Performance reali in dev e produzione**:
  - `src/lib/roadmaps.ts` legge le liste dal `catalog-index.json` precompilato (**zero `import.meta.glob(..., { eager: true })`**) e carica il dettaglio di un solo slug on-demand.
  - `@source not` in `src/styles/global.css` esclude `src/data/`, `IT_notes/`, `temp_it_repo/` e `scripts/` dallo scan Tailwind v4; `watch.ignored` evita sovraccarico su file watcher.
  - Sostituite le vecchie rotte SSR `[...topicId].astro` con **`?topic=<id>`** che apre direttamente il drawer (rimosso `markdown-it-async`).
  - `<ClientRouter />` (View Transitions) garantisce cambi pagina fluidi con cleanup completo di WebGL e `IntersectionObserver` su `astro:before-swap`.
- **Mappe 2D a Fasi + Regioni (`@xyflow/react`)**:
  - **Stage Bar** in alto con apertura di default sulla **Fase 1** (3 moduli orizzontali a tutto schermo) + toggle **Mappa Intera**.
  - Ogni modulo è una **Regione** colorata per fase con titolo completo (zero `truncate`), progress bar integrata, **2–3 nodi Core evidenziati** (differenziazione reale delle priorità), **sotto-nodi cliccabili** e **Nota di Simon** integrata nel footer della regione.
  - Connessioni `smoothstep` pulite solo tra regioni, zero handle visibili, watermark rimosso (`hideAttribution: true`), legenda, fullscreen e minimappa proporzionata.
- **WebGL, Scroll Reveal & Micro-interazioni Awwwards**:
  - Shader aurora viola-ciano nativo in `HeroWebGLCanvas.astro` (zero Three.js, cleanup `WEBGL_lose_context`) e **Interactive Dot-Grid** nella Hero (`mask-image: radial-gradient`, solo desktop).
  - Intro veloce con cycling di **20 font** distinti (`Preloader.tsx`), seguita su prima visita dal **Tour guidato interattivo** bilingue con **`driver.js`** (`GuidedTour.tsx`, 2 percorsi contestuali: **Home 5 step** con benvenuto centrato `1/5` / **Mappa 3 step**, riavviabile dal pulsante `?` in navbar/footer e azzerabile da *Cancella tutti i dati locali*).
  - **Count-up** sui contatori Hero (`25, 13, 12, 5`), shimmer + leggero effetto magnetico `±3px` sulle CTA principali, micro-animazione di conferma su completamento nodo/segnalibro, scrollbar dark sottile (`6px`) e scroll reveal GPU (`translateY(36px) scale(0.98) blur(6px)`, stagger `90ms`, reveal titoli a tendina, spotlight radiale `--mx/--my`).
- **Studio `/ai` unificato & GDPR Livello 1**:
  - Rimossa la duplicazione di `HomeQuickGenerator` dalla Home (sostituita da una card vetrina leggera verso `/ai`).
  - Su `/ai`: **Manuale (No AI)** e **Gemini AI** in primo piano, **Ollama (Locale)** sotto **Opzioni avanzate**, con trasparenza **EU AI Act**.
  - **GDPR Livello 1 (Default Pulito)**: zero cookie di profilazione, zero embed terzi, nessun banner invasivo all'ingresso; pannello tecnico apribile dal footer con pulsante self-service **Cancella tutti i dati locali**, pagine legali bilingui (`/privacy-policy`, `/cookie-policy`), font self-hosted (`@fontsource/*`), favicon custom Dev.Roadmaps e link Obsidian opt-in (`?obsidian=1`).

## Setup e comandi principali

```bash
npm install                   # installa le dipendenze
npm run build:index           # rigenera src/data/catalog-index.json (25 mappe + 5 BP)
npm run dev                   # avvia server dev su http://localhost:3000
npm test                      # esegue unit test Vitest
npm run test:e2e              # esegue suite E2E Playwright
npm run build                 # aggiorna catalog-index.json e compila build statica ibrida
```

## Struttura essenziale

```text
.
|- scripts/
|  |- build-catalog-index.ts  # Genera src/data/catalog-index.json
|  |- build-personal.ts       # Pipeline mappe personali con filtri di pulizia
|  '- prune-and-polish.ts     # Script una-tantum di potatura 24+5 e migrazione link video
|- src/
|  |- components/
|  |  |- HeroWebGLCanvas.astro # Shader aurora WebGL nativo con cleanup Astro ViewTransitions
|  |  |- GuidedTour.tsx        # Tour guidato interattivo lazy con driver.js (Home 5 step / Mappa 3 step)
|  |  |- HomePage.astro        # Homepage snella (Hero WebGL + Dot-Grid, Personali, Studio Card, Core, BP)
|  |  |- Roadmap/              # RoadmapFlowCanvas (Fasi+Regioni) & RoadmapRenderer (?topic=, Drawer)
|  |  '- Generator/            # RoadmapGenerator (Manuale, Gemini AI, Ollama in Opzioni avanzate)
|  |- data/
|  |  |- catalog-index.json    # Indice statico precompilato (25 roadmap + 5 BP)
|  |  |- personal-notes.ts     # Consigli bilingui "Nota di Simon" / "Dal mio studio"
|  |  |- roadmaps/             # 25 cartelle (13 personali + 12 core)
|  |  |- best-practices/       # 5 checklist di ingegneria
|  |  '- projects/             # Progetti pratici locali
|  |- lib/
|  |  |- roadmaps.ts           # Liste da JSON statico + lazy glob per singolo slug
|  |  '- roadmap-flow-layout.ts # Builder puro Fasi + Regioni 2D
|  '- pages/[...lang]/         # Route statiche IT + EN pre-compilate (zero /videos)
'- tests/                      # Vitest (unit) + Playwright (E2E)
```

---

*Struttura visiva delle mappe ispirata al progetto open-source [roadmap.sh](https://roadmap.sh), ricostruita in totale autonomia senza dipendenze dalle loro API o dai loro contenuti.*
