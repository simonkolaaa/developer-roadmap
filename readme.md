# Dev.Roadmaps — Simon Kola

Piattaforma bilingue (Italiano / Inglese) di roadmap tecniche interattive, progettata con estetica OLED `#090A14` (accenti `#8B5CF6` e `#22D3EE`), **mobile/tablet-first**, **conforme GDPR / ePrivacy / EU AI Act** e completamente indipendente da API esterne di terze parti.

Demo / Sito: **[my-dev-roadmap.vercel.app](https://my-dev-roadmap.vercel.app)** · Licenza: [MIT](license)

## Com'è fatto

```text
[Appunti Personali + Catalogo] --(scripts/*.ts)--> [src/data/roadmaps/<slug>/ (3 file)]
                                                           |
[Browser (IT o /en)] <--(Astro 5 SSR + Middleware Cache)--+
        |
        +--> [/search-index.json] (indice leggero caricato solo su ⌘K)
        +--> [RoadmapRenderer React (grafo SVG desktop / lista mobile, drawer, localStorage)]
        +--> [Mermaid locale (lazy import) + Font self-hosted (@fontsource/*)]
        +--> [Studio Crea: Manuale | Gemini (/api/generate-roadmap rate-limited) | Ollama locale]
        +--> [CookieBanner GDPR Liv. 2 + YouTubeConsentGate (opt-in)]
```

### Caratteristiche principali
- **Catalogo completo e coerente**: **75 roadmap** (**12 percorsi personali** + **63 percorsi tecnici** arricchiti offline con Wikipedia REST API e Stack Exchange API), **5 Best Practices** e **40 video masterclass** filtrabili.
- **Navigazione veloce**: `getRoadmapsIndex()` separa i metadati leggeri dal dettaglio completo (`getRoadmapDetail()`), mentre il menu `⌘K` carica `/search-index.json` **on-demand** alla prima apertura. `prefetch` su hover e header `Cache-Control` edge riducono la latenza di cambio pagina.
- **Design System Unificato & Intro Cinetica**: palette unica `#090A14` / `#0F1120` con due soli accenti (`#8B5CF6` Viola, `#22D3EE` Ciano), tipografia title-case su `Space Grotesk` / `DM Sans` / `JetBrains Mono` / `Orbitron` **interamente self-hosted** (`@fontsource/*`, zero chiamate Google Fonts). Il `Preloader` mantiene il ciclo su 23 font e si smonta pulitamente dal DOM al termine.
- **Mobile & Tablet First**: navbar con drawer accessibile (`Esc` e backdrop), `interactive-widget=resizes-content`, `input`/`select` a `>= 16px`, target touch `>= 44px`, `overflow-x: clip` per preservare gli sticky, e apertura automatica in **Vista Lista** su schermi `< 768px` dentro `RoadmapRenderer`.
- **Conformità Europea (GDPR, ePrivacy & EU AI Act)**:
  - Banner cookie **Livello 2** (`CookieBanner.tsx`) con 3 scelte di pari peso (**Accetta Tutti**, **Solo Necessari**, **Personalizza**) e revoca permanente dal footer.
  - Embed **YouTube** bloccati preventivamente tramite `YouTubeConsentGate.tsx` fino al consenso esplicito.
  - Pagine legali bilingui: `/privacy-policy` e `/cookie-policy` (e `/en/...`).
  - Etichettatura esplicita **AI Assistant** sulle tab `Gemini AI` e `Ollama`.
- **Generatore e Sicurezza API**:
  - In **Home**: editor compatto con **Manuale (No AI)** e **Gemini AI**.
  - Su **`/ai`**: Studio completo con **Manuale**, **Gemini AI** e **Ollama locale** (con health-check automatico, stato Online/Offline e comando `OLLAMA_ORIGINS=* ollama serve` copiabile).
  - Endpoint `POST /api/generate-roadmap`: validazione Zod (`topic` 2–120 caratteri) e rate-limit per IP (8 richieste / 10 minuti, HTTP `429` + `Retry-After`).
- **Appunti personali / Obsidian (opt-in)**: i riferimenti locali a Obsidian non sono esposti ai visitatori pubblici; per abilitarli sul proprio browser apri qualsiasi roadmap con **`?obsidian=1`** (disattivabile con **`?obsidian=0`**).
- **Privacy dei dati utente**: progressi, segnalibri (`MarkFavorite`) e mappe custom restano esclusivamente nel `localStorage` del browser, esportabili in JSON o condivisibili via `#share=...`.

## Setup e sviluppo locale

Richiede **Node 20+** (consigliato Node 22+) e **npm**.

### 1. Configurazione (`.env`)
Copia `.env.example` in `.env`:
- `GEMINI_API_KEY`: chiave Google AI Studio (necessaria solo per `/api/generate-roadmap`; il resto del sito e le modalità Manuale/Ollama funzionano senza).
- `PUBLIC_OLLAMA_URL`: opzionale, endpoint locale Ollama (default `http://localhost:11434`). Per l'uso dal browser avvia: `OLLAMA_ORIGINS=* ollama serve`.

### 2. Comandi principali
```bash
npm install                   # installa le dipendenze (inclusi @fontsource/* e mermaid locale)
npm run dev                   # avvia il server locale su http://localhost:3000
npm run build:personal        # rigenera le 12 roadmap personali dagli appunti locali
npm run build:community       # genera/aggiorna le 63 roadmap tecniche (riprendibile)
npm run convert:bp            # converte le best practice nel formato bilingue V2
npm test                      # esegue gli unit test Vitest
npm run test:e2e              # esegue la suite E2E Playwright (desktop + mobile)
npm run build                 # build di produzione Astro + Vercel
```

## Struttura del progetto

```text
.
|- docs/decisions/            # ADR (Architecture Decision Records)
|- scripts/                   # Pipeline offline di generazione catalogo e mappe
|- src/
|  |- components/
|  |  |- CookieBanner.tsx     # Banner consenso GDPR Livello 2 (IT/EN)
|  |  |- YouTubeConsentGate.tsx # Blocco preventivo embed YouTube (opt-in)
|  |  |- PageHeader.astro     # Header condiviso uniforme (pt-28/32, breadcrumb, title-case)
|  |  |- Preloader.tsx        # Intro cinetica (smontata dal DOM a fine animazione)
|  |  |- MermaidRenderer.tsx  # Rendering Mermaid locale con lazy import()
|  |  |- Generator/           # Studio di creazione Manuale / Gemini / Ollama
|  |  |- Roadmap/             # Renderer interattivo (grafo SVG / lista mobile, drawer)
|  |  '- Roadmaps/            # Archivio con sidebar sticky a sinistra e ricerca live
|  |- data/
|  |  |- roadmaps/<slug>/     # 3 file per roadmap (<slug>.md, <slug>.json, content.json)
|  |  |- best-practices/      # 3 file per best practice (5 checklist)
|  |  |- projects/            # Progetti pratici locali (.md)
|  |  '- videos/              # 40 video masterclass locali (.md)
|  |- i18n/                   # Dizionario IT/EN, formatDuration() e helper URL
|  |- lib/                    # Schema Zod, loader indicizzato/dettaglio, cookie-consent, custom-roadmaps
|  |- middleware.ts           # Rewrite /en + header Cache-Control Edge
|  '- pages/                  # Route SSR, /search-index.json, /privacy-policy, /cookie-policy, /api/*
'- tests/                     # Test unitari Vitest ed E2E Playwright
```

## Messa in produzione (Deploy su Vercel)

Il progetto usa `@astrojs/vercel` (`output: 'server'`) per proteggere `GEMINI_API_KEY` lato server.

```bash
npx vercel build              # verifica il pacchetto serverless in locale
npx vercel deploy             # deploy di anteprima su Vercel
npx vercel deploy --prod      # promozione in produzione (imposta GEMINI_API_KEY nelle Env Vars)
```

---

*Struttura visiva delle mappe ispirata al progetto open-source [roadmap.sh](https://roadmap.sh), ricostruita in totale autonomia senza dipendenze dalle loro API o dai loro contenuti.*
