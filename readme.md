# Dev.Roadmaps — Simon Kola

Piattaforma bilingue (Italiano / Inglese) focalizzata su **19 roadmap personali curate + 12 percorsi Core selezionati + 9 Best Practices**, progettata con estetica OLED `#090A14` (`#8B5CF6` Viola / `#22D3EE` Ciano), **Mappe 2D a Fasi e Regioni (`@xyflow/react`)**, **Modale Centrato Split-Screen con Mappe Concettuali Mermaid Auto-Fit**, **WebGL nativo leggero nella Hero**, **mobile/tablet-first** e conformità **GDPR / EU AI Act**.

Sito: **[roadmaps.simonkola.com](https://roadmaps.simonkola.com)** · Portfolio: **[simonkola.com](https://simonkola.com)** · Licenza: [MIT](license)

## Com'è fatto

```text
[Appunti Personali + Catalogo 31 mappe] --(scripts/build-catalog-index.ts)--> [src/data/catalog-index.json]
                                                                                       |
[Browser (IT o /en)] <--(Astro 5 Hybrid Static + ClientRouter + Vercel)--+
        |
        +--> [HeroWebGLCanvas (~110 righe WebGL nativo, pausa fuori viewport, DPR <= 1.5)]
        +--> [RoadmapFlowCanvas (@xyflow/react: Stage Bar Fasi + Regioni 2D orizzontali)]
        +--> [Modale Centrato Split-Screen (?topic=<id>) + Lazy fetch ?contentOnly=1 + Mermaid Pan/Zoom/Fullscreen]
        +--> [Studio /ai: Manuale | Gemini AI (rate-limited) | Opzioni avanzate: Ollama locale]
```

### Punti chiave
- **Catalogo snello e curato**: **31 roadmap** (**19 personali**, guidate da **`come-iniziare-un-progetto`** e arricchite da **`ai-e-utilizzo-pratico`**, **`sistemi-e-reti`**, **`tpsit`**, **`gpoi`**, **`formati-dati-e-markup`**, **`gerarchia-linguaggi`** ed **`maturita` (80/100)**, + **12 Core** non duplicate: Frontend, Backend, Full-Stack, AI Engineer, System Design, API Design, SQL, DevOps, Linux, Git & GitHub, TypeScript, Software Architect), **9 Best Practices** in griglia 3×3 e progetti pratici collegati. I link video YouTube più utili sono integrati direttamente nelle risorse dei nodi rilevanti.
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
  - Intro veloce con cycling di **20 font** distinti (`Preloader.tsx`, flag in memoria `window.__devRoadmapsIntroPlayed`: parte ad ogni `F5 / Ctrl+F5` in Home, mai nei cambi pagina interni), seguita dal **Tour guidato interattivo** bilingue con **`driver.js`** (`GuidedTour.tsx`, **Home 5 step** con benvenuto centrato `1/5` e opzione *"Non mostrare più"* / **Mappa 3 step**, riavviabile dal pulsante `?` in navbar/footer e azzerabile da *Cancella tutti i dati locali*).
  - **Modale Centrato Split-Screen & Mappe Concettuali Auto-Fit (`RoadmapRenderer.tsx`, `MermaidRenderer.tsx`)**: apertura via `createPortal` (`z-[200]`) in modalità **Split-Screen** (`max-w-6xl`, contenuti scrollabili a sinistra + mappa concettuale interattiva con `MAPPA ATTIVA //`, **auto-fit su `viewBox` reale tramite `ResizeObserver`**, pulsante **Adatta/Fit**, zoom/pan, fullscreen e legenda ambra/viola/smeraldo affiancata a destra; impilata pulitamente su mobile) o compatta centrata (`max-w-2xl`) sui nodi senza diagramma. I nodi con mappa concettuale ricevono un micro-accento ambra `#F59E0B` sulla mappa principale.
  - **Count-up** sui contatori Hero (`31, 19, 12, 9`), shimmer + leggero effetto magnetico `±3px` sulle CTA principali, micro-animazione di conferma su completamento nodo/segnalibro, scrollbar dark sottile (`6px`) e scroll reveal GPU (`translateY(36px) scale(0.98) blur(6px)`, stagger `90ms`, reveal titoli a tendina, spotlight radiale `--mx/--my`).
  - **Studio `/ai` unificato, Cloud Sync Opzionale (Supabase UE) & GDPR Livello 1**:
  - Rimossa la duplicazione di `HomeQuickGenerator` dalla Home (sostituita da una card vetrina leggera verso `/ai`).
  - Su `/ai`: **Manuale (No AI)** e **Gemini AI** in primo piano, **Ollama (Locale)** sotto **Opzioni avanzate**, con trasparenza **EU AI Act**, salvataggio locale/JSON libero per ospiti e pulsante **Salva in Cloud** (`dev_roadmaps_state`).
  - **100% Local-First + Account Opzionale Supabase (`eu-central-1`, Francoforte)**: ospiti sempre liberi su tutte le 31 roadmap e 9 Best Practices; accedendo dalla navbar (`AuthModal.tsx`, via email/password oppure OAuth Google/GitHub), progressi, segnalibri e mappe AI vengono uniti in modo non distruttivo (`src/lib/cloud-sync.ts`) con cancellazione self-service GDPR immediata dal Profilo (`supabase.rpc('delete_my_account')`).
  - **GDPR Livello 1 (Default Pulito)**: zero cookie di profilazione, zero embed terzi, nessun banner invasivo all'ingresso; pannello tecnico apribile dal footer con pulsante self-service **Cancella tutti i dati locali**, pagine legali bilingui (`/privacy-policy`, `/cookie-policy`), font self-hosted (`@fontsource/*`), favicon custom Dev.Roadmaps e link Obsidian opt-in (`?obsidian=1`).

## Setup e comandi principali

```bash
npm install                   # installa le dipendenze
npm run build:index           # rigenera src/data/catalog-index.json (31 mappe + 9 BP)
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
|  '- build-personal.ts       # Pipeline mappe personali con filtri di pulizia
|- src/
|  |- components/
|  |  |- Auth/                 # AuthModal.tsx (Sign In / Sign Up, Profilo, Cloud Sync & delete GDPR)
|  |  |- HeroWebGLCanvas.astro # Shader aurora WebGL nativo con cleanup Astro ViewTransitions
|  |  |- GuidedTour.tsx        # Tour guidato interattivo lazy con driver.js (Home 5 step / Mappa 3 step)
|  |  |- HomePage.astro        # Homepage snella (Hero WebGL + Dot-Grid, Personali, Studio Card, Core, BP)
|  |  |- Roadmap/              # RoadmapFlowCanvas (Fasi+Regioni) & RoadmapRenderer (?topic=, Drawer)
|  |  '- Generator/            # RoadmapGenerator (Manuale, Gemini AI, Ollama in Opzioni avanzate)
|  |- data/
|  |  |- catalog-index.json    # Indice statico precompilato (31 roadmap + 9 BP)
|  |  |- personal-notes.ts     # Consigli bilingui "Nota di Simon" / "Dal mio studio"
|  |  |- roadmaps/             # 31 cartelle (19 personali + 12 core)
|  |  |- best-practices/       # 9 checklist di ingegneria (griglia 3×3)
|  |  '- projects/             # Progetti pratici locali
|  |- lib/
|  |  |- supabase.ts           # Client Supabase opzionale con fallback silenzioso Local-First
|  |  |- cloud-sync.ts         # Merge non distruttivo localStorage <-> public.dev_roadmaps_state
|  |  |- roadmaps.ts           # Liste da JSON statico + lazy glob per singolo slug
|  |  '- roadmap-flow-layout.ts # Builder puro Fasi + Regioni 2D
|  '- pages/[...lang]/         # Route statiche IT + EN pre-compilate (zero /videos)
'- tests/                      # Vitest (unit) + Playwright (E2E)
```
