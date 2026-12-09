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
  topic: z.string().trim().min(1, 'Topic is required'),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
  lang: z.enum(['it', 'en']).default('it'),
});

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
        error: 'Topic is required',
        messageIt: 'Inserisci un argomento valido per generare la roadmap.',
        messageEn: 'Please provide a non-empty topic to generate a roadmap.',
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const { topic, level } = reqParsed.data;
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

  const prompt = `Sei un Senior Software Architect bilingue (Italiano e Inglese).
Crea una roadmap di studio strutturata e interattiva per: "${topic}" (livello target: ${level}).

Regole:
- 4-6 sezioni progressive (dalle basi alle competenze avanzate).
- 3-4 topic per sezione, con eventuali 1-2 sotto-argomenti ("children").
- "bodyIt" (con accenti italiani corretti: è, perché, qualità, più) e "bodyEn": spiegazioni sintetiche e chiare (2-3 frasi ciascuna, non prolisse).
- Se conosci una URL ufficiale di documentazione reale (MAI portali roadmap esterni di terze parti), inseriscila in "docUrl" e "docTitle", altrimenti ometti.
- Aggiungi 2 FAQ bilingue.`;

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
                  bodyIt: { type: 'string' },
                  bodyEn: { type: 'string' },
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
