import type { APIRoute } from 'astro';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import {
  CustomRoadmapPayloadSchema,
  type CustomRoadmapPayload,
  type RoadmapContentMap,
  type RoadmapSection,
} from '../../lib/roadmap-schema';

export const prerender = false;

const RequestBodySchema = z.object({
  topic: z
    .string()
    .trim()
    .min(2, 'Topic must be at least 2 characters')
    .max(120, 'Topic must be at most 120 characters'),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
  lang: z.enum(['it', 'en']).default('it'),
});

// Best-effort in-memory sliding-window rate limiter per client IP
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQ = 8;
const rateLimitBuckets = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'local';
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (rateLimitBuckets.get(ip) ?? []).filter((ts) => ts > windowStart);

  if (recent.length >= RATE_LIMIT_MAX_REQ) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000),
    );
    rateLimitBuckets.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  rateLimitBuckets.set(ip, recent);

  // Light housekeeping to avoid unbounded map growth
  if (rateLimitBuckets.size > 500) {
    for (const [key, timestamps] of rateLimitBuckets.entries()) {
      const kept = timestamps.filter((ts) => ts > windowStart);
      if (kept.length === 0) rateLimitBuckets.delete(key);
      else rateLimitBuckets.set(key, kept);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

const AiOutputSchema = z.object({
  titleIt: z.string().min(1),
  titleEn: z.string().min(1),
  briefIt: z.string().min(1),
  briefEn: z.string().min(1),
  sections: z
    .array(
      z.object({
        id: z.string().min(1),
        titleIt: z.string().min(1),
        titleEn: z.string().min(1),
        topics: z
          .array(
            z.object({
              id: z.string().min(1),
              titleIt: z.string().min(1),
              titleEn: z.string().min(1),
              optional: z.boolean().optional(),
              bodyIt: z.string().min(1),
              bodyEn: z.string().min(1),
              docUrl: z.string().optional(),
              docTitle: z.string().optional(),
              children: z
                .array(
                  z.object({
                    id: z.string().min(1),
                    titleIt: z.string().min(1),
                    titleEn: z.string().min(1),
                    optional: z.boolean().optional(),
                  }),
                )
                .optional(),
            }),
          )
          .min(2),
      }),
    )
    .min(3),
  faqs: z
    .array(
      z.object({
        qIt: z.string().min(1),
        qEn: z.string().min(1),
        aIt: z.string().min(1),
        aEn: z.string().min(1),
      }),
    )
    .optional()
    .default([]),
});

function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'node'
  );
}

export const POST: APIRoute = async ({ request }) => {
  const ip = getClientIp(request);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return new Response(
      JSON.stringify({
        error: 'Too many requests',
        messageIt: `Hai raggiunto il limite di richieste AI (${RATE_LIMIT_MAX_REQ} ogni 10 minuti). Riprova tra ${limit.retryAfterSec} secondi oppure usa Manuale/Ollama.`,
        messageEn: `AI rate limit reached (${RATE_LIMIT_MAX_REQ} requests per 10 minutes). Please retry in ${limit.retryAfterSec} seconds or use Manual/Ollama mode.`,
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(limit.retryAfterSec),
        },
      },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return new Response(
      JSON.stringify({
        error: 'Invalid JSON body',
        messageIt: 'Richiesta JSON non valida.',
        messageEn: 'Invalid JSON request body.',
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const reqParsed = RequestBodySchema.safeParse(rawBody);
  if (!reqParsed.success) {
    return new Response(
      JSON.stringify({
        error: 'Invalid topic',
        messageIt: 'Inserisci un argomento valido (tra 2 e 120 caratteri) per generare la roadmap.',
        messageEn: 'Please provide a valid topic (2 to 120 characters) to generate a roadmap.',
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const { topic, level, lang } = reqParsed.data;
  const apiKey =
    process.env.GEMINI_API_KEY || (import.meta.env as any).GEMINI_API_KEY;

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error: 'GEMINI_API_KEY missing',
        messageIt:
          'GEMINI_API_KEY non configurata sul server. Usa la modalità Manuale oppure Ollama locale.',
        messageEn:
          'GEMINI_API_KEY is not configured on the server. Use Manual mode or local Ollama instead.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const prompt = `Sei un Senior Software Architect e formatore tecnico bilingue (Italiano e Inglese).
Crea una roadmap di studio strutturata e interattiva per: "${topic}" (livello target: ${level}, lingua prioritaria UI: ${lang === 'en' ? 'English' : 'Italiano'}).

Regole strutturali:
- 4-6 sezioni progressive (dalle basi alle competenze avanzate).
- 3-4 topic per sezione, con eventuali 1-2 sotto-argomenti ("children").
- Se conosci una URL ufficiale di documentazione reale (MAI portali roadmap esterni di terze parti), inseriscila in "docUrl" e "docTitle", altrimenti ometti.
- Aggiungi 2 FAQ bilingue.

REGOLA EDITORIALE OBBLIGATORIA per OGNI "bodyIt" e "bodyEn" (tutti i nodi):
Scrivi 3-6 frasi chiare, concrete e sostanziose (circa 240-480 caratteri), divise in 2-3 brevi paragrafi separati da "\\n\\n" (nessuna fuffa, mai terminare con ":"):
1. Paragrafo 1 — Definizione immediata dal titolo + scopo: inizia SEMPRE spiegando esplicitamente cos'è l'argomento del titolo e sciogliendo eventuali acronimi (es. "SQL (Structured Query Language) è...", "Docker è..."; in EN "SQL (Structured Query Language) is...", "Docker is..."). Prosegui spiegando a cosa serve e quale problema concreto risolve ("Si usa per..." / "It is used to...").
2. Paragrafo 2 — In pratica / Concetti chiave: spiega brevemente come funziona nel lavoro reale e quali concetti, comandi o strumenti fondamentali include.
- Usa sempre accenti italiani corretti in "bodyIt" (è, perché, qualità, più, cos'è).`;

  const responseSchema = {
    type: 'object',
    properties: {
      titleIt: { type: 'string' },
      titleEn: { type: 'string' },
      briefIt: { type: 'string' },
      briefEn: { type: 'string' },
      sections: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            titleIt: { type: 'string' },
            titleEn: { type: 'string' },
            topics: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  titleIt: { type: 'string' },
                  titleEn: { type: 'string' },
                  optional: { type: 'boolean' },
                  bodyIt: {
                    type: 'string',
                    description:
                      '2-3 brevi paragrafi in italiano (3-6 frasi): definizione immediata dal titolo con acronimo sciolto, scopo ("Si usa per..."), e contesto pratico/concetti chiave.',
                  },
                  bodyEn: {
                    type: 'string',
                    description:
                      '2-3 short English paragraphs (3-6 sentences): immediate title definition expanding acronyms, purpose ("It is used to..."), and practical real-world concepts/tools.',
                  },
                  docUrl: { type: 'string' },
                  docTitle: { type: 'string' },
                  children: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        titleIt: { type: 'string' },
                        titleEn: { type: 'string' },
                        optional: { type: 'boolean' },
                      },
                      required: ['id', 'titleIt', 'titleEn'],
                    },
                  },
                },
                required: ['id', 'titleIt', 'titleEn', 'bodyIt', 'bodyEn'],
              },
            },
          },
          required: ['id', 'titleIt', 'titleEn', 'topics'],
        },
      },
      faqs: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            qIt: { type: 'string' },
            qEn: { type: 'string' },
            aIt: { type: 'string' },
            aEn: { type: 'string' },
          },
          required: ['qIt', 'qEn', 'aIt', 'aEn'],
        },
      },
    },
    required: ['titleIt', 'titleEn', 'briefIt', 'briefEn', 'sections'],
  };

  try {
    const ai = new GoogleGenAI({ apiKey });
    let rawText = '';
    const models = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.5-flash'];
    let lastErr: unknown = null;

    for (const model of models) {
      try {
        const interaction = await ai.interactions.create({
          model: model as any,
          input: prompt,
          ...(model === 'gemini-3.5-flash-lite'
            ? { generation_config: { thinking_level: 'minimal' } }
            : {}),
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: responseSchema,
          },
        });

        rawText =
          (interaction as any).output_text ??
          (interaction as any).outputs?.[(interaction as any).outputs?.length - 1]
            ?.text ??
          '';
        if (rawText) break;
      } catch (err: any) {
        lastErr = err;
        const msg = String(err?.message || err);
        if (!/429|503|rate limit|high demand/i.test(msg)) throw err;
      }
    }

    if (!rawText) {
      throw lastErr || new Error('Empty response from Gemini');
    }

    const aiData = AiOutputSchema.parse(JSON.parse(rawText));

    const usedIds = new Set<string>();
    const uniqueId = (base: string) => {
      let id = slugify(base);
      while (usedIds.has(id)) id += '-x';
      usedIds.add(id);
      return id;
    };

    const sections: RoadmapSection[] = [];
    const content: RoadmapContentMap = {};

    for (const sec of aiData.sections) {
      const topics = [];
      for (const top of sec.topics) {
        const tid = uniqueId(top.id || top.titleEn);
        const children = (top.children ?? []).map((ch) => ({
          id: uniqueId(`${tid}-${ch.id || ch.titleEn}`),
          title: { it: ch.titleIt, en: ch.titleEn },
          ...(ch.optional ? { optional: true } : {}),
        }));
        topics.push({
          id: tid,
          title: { it: top.titleIt, en: top.titleEn },
          ...(top.optional ? { optional: true } : {}),
          children,
        });

        const links: RoadmapContentMap[string]['links'] = [];
        if (
          top.docUrl &&
          /^https?:\/\//i.test(top.docUrl) &&
          !/roadmap\.sh/i.test(top.docUrl)
        ) {
          links.push({
            title: top.docTitle || `${top.titleEn} Docs`,
            url: top.docUrl,
            kind: 'doc',
          });
        }

        content[tid] = {
          it: { body: top.bodyIt },
          en: { body: top.bodyEn },
          links,
        };
      }
      sections.push({
        id: slugify(sec.id || sec.titleEn),
        title: { it: sec.titleIt, en: sec.titleEn },
        topics,
      });
    }

    const now = new Date().toISOString();
    const payload: CustomRoadmapPayload = CustomRoadmapPayloadSchema.parse({
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      slug: slugify(topic),
      frontmatter: {
        title: { it: aiData.titleIt, en: aiData.titleEn },
        brief: { it: aiData.briefIt, en: aiData.briefEn },
        description: { it: aiData.briefIt, en: aiData.briefEn },
        group: 'Percorsi Personali',
        otherGroups: [],
        type: 'skill',
        order: 999,
        source: 'ai',
        isNew: true,
        related: [],
        faqs: (aiData.faqs ?? []).map((f) => ({
          q: { it: f.qIt, en: f.qEn },
          a: { it: f.aIt, en: f.aEn },
        })),
      },
      tree: { sections },
      content,
      createdAt: now,
      updatedAt: now,
    });

    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    const status = err?.status || err?.statusCode || 500;
    const isRateLimit = status === 429 || /429|rate limit/i.test(String(err?.message));
    return new Response(
      JSON.stringify({
        error: err?.message || 'Generation failed',
        messageIt: isRateLimit
          ? 'Limite richieste Gemini temporaneamente raggiunto. Riprova tra qualche secondo oppure usa Ollama/Manuale.'
          : 'Errore nella sintesi Gemini AI. Riprova o usa la modalità Manuale.',
        messageEn: isRateLimit
          ? 'Gemini rate limit temporarily reached. Please retry in a few seconds or use Ollama/Manual mode.'
          : 'Gemini AI synthesis failed. Please retry or switch to Manual mode.',
      }),
      {
        status: isRateLimit ? 429 : 500,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }
};
