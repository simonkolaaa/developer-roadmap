# ADR 0004 — Provider Generativi Duali (Manuale, Gemini AI e Ollama Locale)

- **Stato**: Accettata (2026-12-09)
- **Contesto**: L'utente vuole creare roadmap personalizzate direttamente dalla Home (e da `/ai`) sia **senza AI** sia **con AI** usando una propria chiave Gemini oppure un motore locale come Ollama. Inoltre, durante lo sviluppo della pipeline offline è stato misurato empiricamente il comportamento dei modelli disponibili via `@google/genai` (Interactions API).
- **Dati misurati**:
  - `gemini-3.8-flash` (anche con `thinking_level: 'low'`): ~35–60s per singola chiamata JSON strutturata (incompatibile con `THINKING_LEVEL_MINIMAL`, e a rischio timeout sulle funzioni serverless).
  - `gemini-3.5-flash-lite` con `thinking_level: 'minimal'`: ~1.5–2.8s su payload piccoli, ~15–25s su chunk da 15 topic; Free Tier limitato a **15 RPM**.
  - `gemini-2.5-flash`: 404 Not Found per nuovi utenti.
- **Decisione**:
  1. **Modalità Manuale**: editor completo ad albero lato client senza alcuna dipendenza di rete, con possibilità di partire da zero o clonare un blueprint esistente.
  2. **Gemini AI**: endpoint serverless `POST /api/generate-roadmap` su Vercel che usa `@google/genai` (`interactions.create`, `model: 'gemini-3.5-flash-lite'`, `thinking_level: 'minimal'`, `response_format` JSON Schema) mantenendo `GEMINI_API_KEY` protetta lato server. Gli script batch offline (`scripts/lib/gemini-rate-limit.ts`) applicano un pacer a 4.5s (~13.3 RPM) e retry automatico su 429/503.
  3. **Ollama Locale**: chiamata diretta dal browser verso `PUBLIC_OLLAMA_URL` (`/api/tags` + `/api/chat` con `format` JSON Schema) per zero costi e privacy offline sul PC dell'utente, con guida CORS (`OLLAMA_ORIGINS=*`) integrata in UI.
- **Conseguenze**:
  - L'utente non è mai bloccato se manca la chiave API o se è offline.
  - Tutte e tre le modalità producono lo stesso formato `CustomRoadmapPayload` validato con Zod, salvabile in `localStorage` e condivisibile tramite `#share=...`.
