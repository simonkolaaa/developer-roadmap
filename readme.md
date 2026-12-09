# SIMON KOLA // NEXUS v2

Piattaforma bilingue (Italiano / Inglese) di roadmap tecniche interattive, costruita a partire dai propri appunti universitari (`IT_notes`) e da blueprint originali arricchiti con fonti pubbliche, con generatore integrato manuale, Gemini AI e Ollama locale.

Demo / Sito: **[my-dev-roadmap.vercel.app](https://my-dev-roadmap.vercel.app)** · Licenza: [MIT](license)

## Com'è fatto

```text
[IT_notes + Catalogo] --(scripts/*.ts)--> [src/data/roadmaps/<slug>/ (3 file)]
                                                  |
[Browser (IT o /en)] <--(Astro SSR + Middleware)--+
        |
        +--> [RoadmapRenderer React (pan/zoom, drawer, localStorage)]
        +--> [Studio Crea: Manuale | Gemini (/api/generate-roadmap) | Ollama localhost]
```

- **Indipendenza completa**: nessuna chiamata alle API esterne di `roadmap.sh` e nessun riutilizzo dei loro contenuti; il grafo di ogni percorso è salvato localmente in 3 file validati con Zod (`<slug>.md`, `<slug>.json`, `content.json`).
- **Percorsi personali + Community**: `scripts/build-personal.ts` estrae sezioni, paragrafi e mappe Mermaid direttamente da `IT_notes`; `scripts/build-community.ts` genera mappe originali per le sezioni senza appunti e le arricchisce offline con **Wikipedia REST API** e **Stack Exchange API**.
- **Generatore in Home e `/ai`**: tre modalità reali — **Manuale** (editor ad albero senza AI), **Gemini AI** (serverless su Vercel con chiave protetta in `GEMINI_API_KEY`) e **Ollama** (dal browser su `http://localhost:11434`).
- **Dove stanno i dati**: le mappe personalizzate e il progresso nodo per nodo (`Completato` / `In studio` / `Salta`) sono salvati esclusivamente nel `localStorage` del browser (`nexus-custom:*` e `nexus-progress:*`), esportabili in JSON o condivisibili tramite URL compresso (`#share=...`).
- **Bilingue IT / EN senza duplicare file**: `src/middleware.ts` intercetta il prefisso `/en`, imposta `Astro.locals.lang = 'en'` e riscrive internamente la rotta.

## Setup e sviluppo locale

Richiede **Node 20+** (consigliato Node 22+) e **npm**.

### 1. Configurazione (`.env`)
Copia `.env.example` in `.env` e compila:
- `GEMINI_API_KEY`: chiave Google AI Studio (obbligatoria solo per l'endpoint `/api/generate-roadmap` e per gli script di generazione/traduzione; il resto del sito e la modalità Manuale/Ollama funzionano anche senza).
- `PUBLIC_OLLAMA_URL`: opzionale, URL locale di Ollama esposto al browser (default `http://localhost:11434`). Per usare Ollama dal browser avvia il demone con `OLLAMA_ORIGINS=* ollama serve`.

### 2. Comandi principali
```bash
npm install                   # installa le dipendenze
npm run dev                   # avvia il server locale su http://localhost:3000
npm run build:personal        # rigenera le 12 roadmap personali da IT_notes
npm run build:community       # genera/aggiorna le 63 roadmap community (riprendibile)
npm run convert:bp            # converte le best practice nel formato bilingue V2
npm test                      # esegue gli unit test Vitest (schema, parser, i18n, share)
npm run test:e2e              # esegue la suite E2E Playwright su tutte le rotte
npm run build                 # build di produzione Astro + Vercel
```

## Struttura del progetto

```text
.
|- IT_notes/                  # Vault personale Markdown + Mermaid (fonte percorsi personali)
|- docs/decisions/            # ADR (Architecture Decision Records) delle scelte chiave
|- scripts/                   # Pipeline offline (catalog.ts, build-personal.ts, build-community.ts, convert-best-practices.ts)
|- src/
|  |- components/
|  |  |- Generator/           # Studio di creazione Manuale / Gemini / Ollama
|  |  |- Roadmap/             # Renderer interattivo (spina centrale, rami SVG, drawer, progress)
|  |  |- Roadmaps/            # Archivio con filtri per dominio e Bento grid personale
|  |  '- ...                  # Preloader, WebGL shader, Lenis+GSAP runtime, Nav, Footer
|  |- data/
|  |  |- roadmaps/<slug>/     # 3 file per roadmap (<slug>.md, <slug>.json, content.json)
|  |  |- best-practices/      # 3 file per best practice
|  |  |- projects/            # Progetti pratici locali (.md)
|  |  '- videos/              # Video masterclass locali (.md)
|  |- i18n/                   # Dizionario IT/EN e helper di localizzazione URL
|  |- lib/                    # Schema Zod, loader unificato, storage custom-roadmaps
|  |- middleware.ts           # Rewrite trasparente /en -> lingua 'en'
|  '- pages/                  # Route SSR/statiche e endpoint /api/generate-roadmap
'- tests/                     # Test unitari Vitest ed E2E Playwright
```

## Messa in produzione (Deploy su Vercel)

Il progetto usa `@astrojs/vercel` (`output: 'server'`) per proteggere `GEMINI_API_KEY` lato server.

```bash
npx vercel build              # verifica il pacchetto serverless in locale
npx vercel deploy             # deploy di anteprima su Vercel
npx vercel deploy --prod      # promozione in produzione (ricorda GEMINI_API_KEY nelle Env Vars)
```

---

*Struttura visiva delle mappe ispirata al progetto open-source [roadmap.sh](https://roadmap.sh), ricostruita in totale autonomia senza dipendenze dalle loro API o dai loro contenuti.*
