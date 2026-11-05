import type { APIRoute } from 'astro';

export const prerender = false;

interface NodeDef {
  title: string;
  description: string;
  links?: { title: string; url: string }[];
}

function buildIntelligentBlueprint(rawTopic: string): {
  diagram: string;
  definitions: Record<string, NodeDef>;
  source: string;
} {
  const cleanTopic = rawTopic.trim().replace(/["`[\]{}()]/g, '') || 'Software Engineering';
  const lower = cleanTopic.toLowerCase();

  // Domain-specialized templates or adaptive engineering blueprint
  let stages: {
    id: string;
    label: string;
    desc: string;
    url: string;
  }[] = [];

  if (lower.includes('rust') || lower.includes('go') || lower.includes('sistema') || lower.includes('backend')) {
    stages = [
      { id: 'A', label: `Fondamenta & Sintassi: ${cleanTopic}`, desc: `Architettura del compilatore/runtime, gestione della memoria, tipi primitivi e toolchain ufficiale per ${cleanTopic}.`, url: 'https://roadmap.sh/backend' },
      { id: 'B', label: 'Ownership, Concorrenza & Memoria', desc: 'Gestione sicura dello stato condiviso, async/await, thread pool, canali di comunicazione e prevenzione race condition.', url: 'https://doc.rust-lang.org/book/' },
      { id: 'C', label: 'Design Modulare & Error Handling', desc: 'Pattern Result/Option, propagazione degli errori tipizzata, interfacce/trait e organizzazione di workspace enterprise.', url: 'https://roadmap.sh/software-design-architecture' },
      { id: 'D', label: 'Networking, HTTP/gRPC & API', desc: 'Costruzione di servizi ad alte prestazioni con REST, gRPC, WebSockets, serializzazione zero-copy e middleware.', url: 'https://grpc.io/docs/' },
      { id: 'E', label: 'Persistenza Dati & Query Engine', desc: 'Integrazione con PostgreSQL, Redis, connection pooling, migrazioni transazionali e ottimizzazione indici.', url: 'https://www.postgresql.org/docs/' },
      { id: 'F', label: 'Sicurezza, Auth & Crittografia', desc: 'Zero-Trust API security, JWT/OAuth2, rate limiting distribuito, validazione input e protezione segreti.', url: 'https://owasp.org/' },
      { id: 'G', label: 'Testing, Profiling & Benchmark', desc: 'Unit/Integration test, property-based testing, flamegraph profiling della CPU/RAM e benchmark continui.', url: 'https://roadmap.sh' },
      { id: 'H', label: 'Osservabilità & Cloud Deploy', desc: 'OpenTelemetry tracing, metriche Prometheus, container multi-stage Docker e orchestrazione cloud-native.', url: 'https://opentelemetry.io/docs/' },
    ];
  } else if (lower.includes('ai') || lower.includes('llm') || lower.includes('machine') || lower.includes('rag') || lower.includes('agent')) {
    stages = [
      { id: 'A', label: `Fondamenta Mathematical & ${cleanTopic}`, desc: `Algebra lineare applicata, probabilità, architettura Transformer, tokenizzazione e meccanismi di Self-Attention.`, url: 'https://roadmap.sh/ai-engineer' },
      { id: 'B', label: 'Prompt Engineering & Structured Output', desc: 'System prompting avanzato, Chain-of-Thought, validazione JSON Schema deterministica e function calling.', url: 'https://platform.openai.com/docs/' },
      { id: 'C', label: 'Embeddings & Vector Databases', desc: 'Rappresentazione semantica ad alta dimensionalità, HNSW indexing, hybrid search (BM25 + Dense) e reranking.', url: 'https://roadmap.sh/ai-engineer' },
      { id: 'D', label: 'Architetture RAG & Knowledge Graph', desc: 'Chunking semantico, pipeline di ingestione multimodale, GraphRAG e riduzione sistematica delle allucinazioni.', url: 'https://python.langchain.com/docs/' },
      { id: 'E', label: 'Sistemi Multi-Agente & Tool Use', desc: 'Orchestrazione di agenti autonomi con memoria episodica, pianificazione iterativa, MCP server e sandbox.', url: 'https://modelcontextprotocol.io/' },
      { id: 'F', label: 'Valutazione (Evals) & Guardrails', desc: 'LLM-as-a-Judge, metriche di fedeltà/rilevanza, sicurezza contro Prompt Injection e filtri PII.', url: 'https://roadmap.sh/ai-engineer' },
      { id: 'G', label: 'Fine-Tuning (LoRA) & Quantizzazione', desc: 'Adattamento PEFT/QLoRA su domini verticali, quantizzazione GGUF/AWQ e inferenza ad alto throughput (vLLM).', url: 'https://huggingface.co/docs' },
      { id: 'H', label: 'LLMOps, Caching Semantico & Produzione', desc: 'Streaming SSE a bassa latenza, semantic caching, tracciamento token/costi e deploy scalabile.', url: 'https://opentelemetry.io/' },
    ];
  } else if (lower.includes('webgl') || lower.includes('shader') || lower.includes('three') || lower.includes('frontend') || lower.includes('ui')) {
    stages = [
      { id: 'A', label: `Core Rendering & ${cleanTopic}`, desc: `Pipeline grafica del browser, Critical Rendering Path, DOM/CSSOM, compositing layer e architettura a 60/120 FPS.`, url: 'https://developer.mozilla.org/' },
      { id: 'B', label: 'Matematica Vettoriale & Matrici 3D', desc: 'Vettori, prodotto scalare/vettoriale, matrici di proiezione, quaternioni e trasformazioni nello spazio.', url: 'https://thebookofshaders.com/' },
      { id: 'C', label: 'GLSL Vertex & Fragment Shaders', desc: 'Programmazione GPU diretta, coordinate UV, Signed Distance Fields (SDF), rumore Simplex/Perlin e FBM.', url: 'https://thebookofshaders.com/' },
      { id: 'D', label: 'Three.js / React Three Fiber', desc: 'Scene graph, geometrie custom, BufferAttribute, ShaderMaterial, luci fisiche PBR e controlli camera.', url: 'https://threejs.org/docs/' },
      { id: 'E', label: 'Fisica Interattiva & Spring Dynamics', desc: 'Inerzia al cursore, attrazione magnetica, simulazione particellare GPU (FBO ping-pong) e raycasting.', url: 'https://pmnd.rs/' },
      { id: 'F', label: 'Post-Processing & Distorsioni Ottiche', desc: 'RenderTarget multi-pass, aberrazione cromatica, bloom selettivo, fluido dinamico e film grain.', url: 'https://threejs.org/' },
      { id: 'G', label: 'Tipografia Cinetica & Layout Asimmetrico', desc: 'Variable fonts reattivi allo scroll/velocità, transizioni ViewTransitions e griglie editoriali.', url: 'https://www.awwwards.com/' },
      { id: 'H', label: 'Ottimizzazione GPU, DPR & Accessibilità', desc: 'Controllo DevicePixelRatio adattivo, instanced rendering, pausa offscreen e rispetto di prefers-reduced-motion.', url: 'https://web.dev/performance/' },
    ];
  } else {
    stages = [
      { id: 'A', label: `1. Fondamenta & Concetti Core: ${cleanTopic}`, desc: `Principi architetturali, terminologia tecnica, modelli mentali e configurazione dell'ambiente per ${cleanTopic}.`, url: `https://www.google.com/search?q=${encodeURIComponent(cleanTopic + ' official documentation')}` },
      { id: 'B', label: `2. Strutture Dati & Sintassi Operativa`, desc: `Costrutti fondamentali, pattern idiomatici, gestione del flusso di esecuzione e modularizzazione in ${cleanTopic}.`, url: `https://www.google.com/search?q=${encodeURIComponent(cleanTopic + ' core concepts guide')}` },
      { id: 'C', label: `3. Tooling, CLI & Automazione`, desc: `Gestione delle dipendenze, linting, formattazione, build pipeline e strumenti di debugging avanzato.`, url: `https://roadmap.sh` },
      { id: 'D', label: `4. Architettura & Design Patterns`, desc: `Separazione delle responsabilità, scalabilità orizzontale/verticale, disaccoppiamento e resilienza.`, url: `https://roadmap.sh/software-design-architecture` },
      { id: 'E', label: `5. Integrazione Dati, API & Stato`, desc: `Comunicazione sincrona/asincrona, persistenza, caching strategico e sincronizzazione dello stato.`, url: `https://roadmap.sh/backend` },
      { id: 'F', label: `6. Sicurezza & Hardening`, desc: `Analisi delle vulnerabilità comuni, autenticazione/autorizzazione, protezione dei segreti e validazione.`, url: `https://roadmap.sh/cyber-security` },
      { id: 'G', label: `7. Testing Automatico & Qualità`, desc: `Strategie di Unit, Integration ed End-to-End testing, analisi statica e copertura dei casi limite.`, url: `https://roadmap.sh` },
      { id: 'H', label: `8. Performance, CI/CD & Produzione`, desc: `Ottimizzazione dei colli di bottiglia, telemetria in produzione, deploy continuo e progetti reali.`, url: `https://roadmap.sh/devops` },
    ];
  }

  const diagram = [
    'flowchart TD',
    `  A["${stages[0].label}"] --> B["${stages[1].label}"]`,
    `  A --> C["${stages[2].label}"]`,
    `  B --> D["${stages[3].label}"]`,
    `  C --> D`,
    `  D --> E["${stages[4].label}"]`,
    `  D --> F["${stages[5].label}"]`,
    `  E --> G["${stages[6].label}"]`,
    `  F --> G`,
    `  G --> H["${stages[7].label}"]`,
  ].join('\n');

  const definitions: Record<string, NodeDef> = {};
  for (const s of stages) {
    definitions[s.id] = {
      title: s.label,
      description: s.desc,
      links: [
        { title: 'Documentazione & Risorse Ufficiali', url: s.url },
        {
          title: `Approfondisci "${s.label}"`,
          url: `https://www.google.com/search?q=${encodeURIComponent(cleanTopic + ' ' + s.label)}`,
        },
      ],
    };
  }

  return {
    diagram,
    definitions,
    source: 'nexus-engine',
  };
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json().catch(() => ({}));
    const prompt = String(body?.prompt || '').trim();
    if (!prompt) {
      return new Response(
        JSON.stringify({ error: 'Inserisci un argomento valido per generare la roadmap.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const getEnv = (key: string) => {
      // @ts-ignore
      if (typeof process !== 'undefined' && process.env && process.env[key]) {
        // @ts-ignore
        return process.env[key];
      }
      // @ts-ignore
      return import.meta.env?.[key];
    };

    const apiKey = getEnv('GEMINI_API_KEY');
    const fallbackBlueprint = buildIntelligentBlueprint(prompt);

    if (!apiKey) {
      return new Response(JSON.stringify(fallbackBlueprint), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Try Gemini / Gemma models in order of reliability
    const candidateModels = [
      'gemini-2.0-flash',
      'gemma-3-27b-it',
      'gemma-4-31b-it',
    ];

    for (const modelName of candidateModels) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `Sei un Principal Software Architect. Genera ESCLUSIVAMENTE un diagramma Mermaid JS (flowchart TD) che rappresenti una roadmap ingegneristica logica e sequenziale in italiano per padroneggiare: ${prompt}.
Il diagramma deve avere 8-10 nodi chiari (es. A["1. Fondamenta"] --> B["2. Architettura"]).
Regole ferree:
1. Usa solo sintassi valida Mermaid (flowchart TD). Evita parentesi tonde non quotate dentro le etichette: usa sempre le virgolette es. A["Testo del nodo"].
2. Racchiudi il codice in un blocco \`\`\`mermaid ... \`\`\`.`,
                    },
                  ],
                },
              ],
              generationConfig: { temperature: 0.3 },
            }),
          }
        );

        if (!response.ok) continue;
        const data = await response.json();
        let text: string =
          data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (!text) continue;

        const mermaidMatch = text.match(/```(?:mermaid)?\n?([\s\S]*?)```/);
        if (mermaidMatch && mermaidMatch[1]) {
          text = mermaidMatch[1].trim();
        }

        if (
          !text.toLowerCase().startsWith('flowchart') &&
          !text.toLowerCase().startsWith('graph')
        ) {
          text = 'flowchart TD\n' + text;
        }

        return new Response(
          JSON.stringify({
            diagram: text,
            definitions: fallbackBlueprint.definitions,
            source: modelName,
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      } catch {
        // try next model
      }
    }

    // Guaranteed working fallback if all remote models rate-limit or fail
    return new Response(JSON.stringify(fallbackBlueprint), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    const emergency = buildIntelligentBlueprint('Software Architecture');
    return new Response(JSON.stringify(emergency), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
