# Dev.Roadmaps — Simon Kola

Piattaforma bilingue (Italiano / Inglese) focalizzata su **roadmap personali curate + percorsi Core selezionati + Best Practices**, progettata con estetica OLED `#090A14` (`#8B5CF6` Viola / `#22D3EE` Ciano), **Mappe 2D a Fasi e Regioni**, **Modale Centrato Split-Screen con Mappe Concettuali Mermaid Auto-Fit**, **WebGL nativo leggero nella Hero**, **mobile/tablet-first** e conformità **GDPR / EU AI Act**.

Sito: **[roadmaps.simonkola.com](https://roadmaps.simonkola.com)** · Portfolio: **[simonkola.com](https://simonkola.com)** · Licenza: [MIT](license)

## Com'è fatto

```text
[Appunti Personali + Catalogo 33 mappe] --(scripts/build-catalog-index.ts)--> [src/data/catalog-index.json]
                                                                                       |
[Browser (IT o /en)] <--(Astro 5 Hybrid Static + ClientRouter + Vercel)--+
        |
        +--> [HeroWebGLCanvas (~110 righe WebGL nativo, pausa fuori viewport, DPR <= 1.5)]
        +--> [RoadmapFlowCanvas (@xyflow/react: Stage Bar Fasi + Regioni 2D orizzontali)]
        +--> [Modale Centrato Split-Screen (?topic=<id>) + Lazy fetch ?contentOnly=1 + Mermaid Pan/Zoom/Fullscreen]
        +--> [Studio /ai: Manuale | Gemini AI (rate-limited) | Opzioni avanzate: Ollama locale]
```

### Punti chiave
- **Catalogo snello e curato**: **33 roadmap** (**21 personali**, guidate da **`come-iniziare-un-progetto`** e arricchite da **`ai-e-utilizzo-pratico`**, **`sistemi-e-reti`**, **`tpsit`**, **`gpoi`**, **`formati-dati-e-markup`**, **`gerarchia-linguaggi`**, **`anatomia-progetto-moderno`**, **`npm-playwright-e2e`** ed **`maturita` (80/100)**, + **12 Core**: Frontend, Backend, Full-Stack, AI Engineer, System Design, API Design, SQL, DevOps, Linux, Git & GitHub, TypeScript, Software Architect), **11 Best Practices** (incluse **`ai-agent-workflow`** e **`programmazione-moderna-vs-tradizionale`**) e progetti pratici collegati. Tutti i **1.045 nodi** (IT + EN) e lo Studio AI seguono una struttura didattica chiara in 2–3 paragrafi (definizione dal titolo con acronimi sciolti, scopo/problema risolto e concetti pratici reali).
- **Performance reali in dev e produzione**:
  - `src/lib/roadmaps.ts` legge le liste dal `catalog-index.json` precompilato e carica il dettaglio di un solo slug on-demand.
- **Mappe 2D a Fasi + Regioni**:
  - **Stage Bar** in alto con apertura di default sulla **Fase 1** (3 moduli orizzontali a tutto schermo) + toggle **Mappa Intera**.
  - Ogni modulo è una **Regione** colorata per fase con titolo completo, progress bar integrata, **2–3 nodi Core evidenziati** (differenziazione reale delle priorità), **sotto-nodi cliccabili** e **Nota di Simon** integrata nel footer della regione.
  - Connessioni `smoothstep` pulite solo tra regioni, **zoom iniziale leggibile automatico** (`~0.88` desktop / `~0.70` mobile sulle mappe grandi invece del fit microscopico), pulsanti **Adatta** (`minZoom: 0.15`, animazione 400ms) e **Inizio**, legenda, fullscreen e minimappa proporzionata.
- **WebGL, Scroll Reveal & Micro-interazioni Awwwards**:
  - Shader aurora viola-ciano nativo e **Interactive Dot-Grid** nella Hero (`mask-image: radial-gradient`, solo desktop).
  - Intro veloce con cycling di **20 font** distinti seguita dal **Tour guidato interattivo** bilingue con **`driver.js`** (`GuidedTour.tsx`, **Home 5 step** con benvenuto centrato `1/5` e opzione *"Non mostrare più"* / **Mappa 3 step**, riavviabile dal pulsante `?` in navbar/footer e azzerabile da *Cancella tutti i dati locali*).
  - **Modale Centrato Split-Screen & Mappe Concettuali Auto-Fit (`RoadmapRenderer.tsx`, `MermaidRenderer.tsx`)**: apertura via `createPortal` in modalità **Split-Screen** (`max-w-6xl`, contenuti scrollabili a sinistra + mappa concettuale interattiva con `MAPPA ATTIVA //`, **auto-fit su `viewBox` reale tramite `ResizeObserver`**, pulsante **Adatta/Fit**, zoom/pan, fullscreen e legenda ambra/viola/smeraldo affiancata a destra; impilata pulitamente su mobile) o compatta centrata (`max-w-2xl`) sui nodi senza diagramma. I nodi con mappa concettuale ricevono un micro-accento ambra `#F59E0B` sulla mappa principale.
  - **Count-up** sui contatori Hero (`33, 21, 12, 11`), shimmer + leggero effetto magnetico `±3px` sulle CTA principali, micro-animazione di conferma su completamento nodo/segnalibro, scrollbar dark sottile (`6px`) e scroll reveal GPU (`translateY(36px) scale(0.98) blur(6px)`, stagger `90ms`, reveal titoli a tendina, spotlight radiale `--mx/--my`).
  - **Studio `/ai` unificato, Cloud Sync Opzionale (Supabase UE) & GDPR Livello 1**:
  - Rimossa la duplicazione di `HomeQuickGenerator` dalla Home (sostituita da una card vetrina leggera verso `/ai`).
  - Su `/ai`: **Manuale (No AI)** e **Gemini AI** in primo piano, **Ollama (Locale)** sotto **Opzioni avanzate**, con trasparenza **EU AI Act**, salvataggio locale/JSON libero per ospiti e pulsante **Salva in Cloud** (`dev_roadmaps_state`).
  - **100% Local-First + Account Opzionale Supabase**: ospiti sempre liberi su tutte le 33 roadmap e 11 Best Practices; la sezione **Le Mie Mappe** (contrassegnata dal lucchetto in navbar) e il salvataggio personalizzato sono riservati agli utenti autenticati (email/password oppure OAuth Google/GitHub) con Cloud Sync non distruttivo e cancellazione self-service GDPR immediata dal Profilo.
  - **GDPR Livello 1 (Default Pulito)**: zero cookie di profilazione, zero embed terzi, nessun banner invasivo all'ingresso; pannello tecnico apribile dal footer con pulsante self-service **Cancella tutti i dati locali**, pagine legali bilingui (`/privacy-policy`, `/cookie-policy`), font self-hosted (`@fontsource/*`), favicon custom Dev.Roadmaps e link Obsidian opt-in (`?obsidian=1`).

## Setup e comandi principali

```bash
npm install                   # installa le dipendenze
npm run build:index           # rigenera src/data/catalog-index.json (33 mappe + 11 BP)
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
|  |  |- catalog-index.json    # Indice statico precompilato (33 roadmap + 11 BP)
|  |  |- personal-notes.ts     # Consigli bilingui "Nota di Simon" / "Dal mio studio"
|  |  |- roadmaps/             # 33 cartelle (21 personali + 12 core)
|  |  |- best-practices/       # 11 checklist di ingegneria
|  |  '- projects/             # Progetti pratici locali
|  |- lib/
|  |  |- supabase.ts           # Client Supabase opzionale con fallback silenzioso Local-First
|  |  |- cloud-sync.ts         # Merge non distruttivo localStorage <-> public.dev_roadmaps_state
|  |  |- roadmaps.ts           # Liste da JSON statico + lazy glob per singolo slug
|  |  '- roadmap-flow-layout.ts # Builder puro Fasi + Regioni 2D
|  '- pages/[...lang]/         # Route statiche IT + EN pre-compilate (zero /videos)
'- tests/                      # Vitest (unit) + Playwright (E2E)
```
