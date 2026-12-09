# ADR 0003 — Bilingue IT/EN Tramite Middleware Rewrite

- **Stato**: Accettata (2026-12-09)
- **Contesto**: Il sito deve supportare Italiano (lingua principale) e Inglese su tutte le pagine (archivio, roadmap, topic, best practice, video, about, generatore) senza duplicare decine di file sotto `src/pages/en/...`.
- **Decisione**: Non usare il routing `i18n` integrato di Astro con duplicazione delle pagine. Utilizzare invece `src/middleware.ts`: se `pathname` è `/en` o inizia con `/en/`, imposta `context.locals.lang = 'en'` e richiama `context.rewrite(strippedPath)` mantenendo l'URL `/en/...` nel browser (escludendo `/api/*` e gli asset statici). Tutte le stringhe UI passano per `src/i18n/ui.ts` e le pagine usano `export const prerender = false`.
- **Conseguenze**:
  - Nessun file `.astro` duplicato tra `it` ed `en`.
  - Compatibilità nativa con `@astrojs/vercel` (`output: 'server'`) e tag `hreflang` automatici in `BaseLayout.astro`.
  - Richiede che le pagine usino SSR (`prerender = false`) affinché `Astro.locals.lang` sia valutato per ogni richiesta.
