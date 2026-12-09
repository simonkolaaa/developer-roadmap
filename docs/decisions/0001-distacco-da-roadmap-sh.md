# ADR 0001 — Distacco Completo da roadmap.sh

- **Stato**: Accettata (2026-12-09)
- **Contesto**: Il repository era un fork di `roadmap.sh` con oltre 560 componenti (Team, Billing, Auth, Courses, Leaderboard), 213 riferimenti diretti al progetto originale e 135 chiamate a `api.roadmap.sh`. Le cartelle roadmap puntavano a `/jsons/roadmaps/*` inesistenti, lasciando vuota la sezione `/roadmaps`, e la licenza dei contenuti originali non ne consente il riutilizzo commerciale o derivato indiscriminato.
- **Decisione**: Mantenere l'impostazione visiva (catalogo a gruppi, barra HUD con breadcrumb, grafo ad albero con nodi cliccabili e sezioni Video / Best Practices), ma eliminare ogni chiamata alle API `roadmap.sh`, rimuovere i loro JSON/Markdown dei grafi e rigenerare tutti i contenuti da zero (dai propri appunti `IT_notes` o tramite pipeline dedicata).
- **Conseguenze**:
  - Zero errori di rete verso domini esterni e zero pagine vuote.
  - Il codice di business non utilizzato (auth, billing, team) viene eliminato, riducendo drasticamente il bundle e la superficie di manutenzione.
  - Rimane solo un credito trasparente nella pagina `About` e nel `README.md`.
