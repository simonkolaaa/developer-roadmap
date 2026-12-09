# ADR 0002 — Struttura Dati Consolidata a 3 File per Roadmap

- **Stato**: Accettata (2026-12-09)
- **Contesto**: Il formato originale di `roadmap.sh` salvava coordinate `x/y` fisse di un editor visuale più centinaia di file `.md` individuali nella sottocartella `content/` per ogni singola roadmap (quasi 10.000 file totali nel repository).
- **Decisione**: Adottare una struttura consolidata e validata con **Zod** (`src/lib/roadmap-schema.ts`) composta da esattamente **3 file** per ogni roadmap e best practice:
  1. `<slug>.md`: solo frontmatter bilingue (`title`, `brief`, `description`, `group`, `type`, `order`, `source`, `related`, `faqs`).
  2. `<slug>.json`: albero logico puro (`sections -> topics -> children`) senza coordinate assolute `x/y`.
  3. `content.json`: dizionario `topicId -> { it, en, links, diagram?, notePath? }`.
- **Conseguenze**:
  - Riduzione di oltre il 95% del numero di file nel repository.
  - Un unico renderer (`RoadmapRenderer.tsx`) calcola automaticamente il layout a spina centrale con rami SVG per tutte le roadmap, le best practice e le mappe create dall'utente.
  - Un singolo punto di accesso (`src/lib/roadmaps.ts`) carica tutto tramite `import.meta.glob` con validazione sicura.
