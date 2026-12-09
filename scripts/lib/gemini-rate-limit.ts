import fs from 'node:fs';
import path from 'node:path';
import type { GoogleGenAI } from '@google/genai';

export function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

interface ModelConfig {
  id: string;
  thinkingMinimal: boolean;
  lastCallAt: number;
  cooldownUntil: number;
  tail: Promise<void>;
}

const MODEL_POOL: ModelConfig[] = [
  {
    id: 'gemini-3.1-flash-lite',
    thinkingMinimal: false,
    lastCallAt: 0,
    cooldownUntil: 0,
    tail: Promise.resolve(),
  },
  {
    id: 'gemini-3.5-flash',
    thinkingMinimal: false,
    lastCallAt: 0,
    cooldownUntil: 0,
    tail: Promise.resolve(),
  },
  {
    id: 'gemini-3.5-flash-lite',
    thinkingMinimal: true,
    lastCallAt: 0,
    cooldownUntil: 0,
    tail: Promise.resolve(),
  },
];

// Each model has its own 15 RPM quota -> 1 req / 4.5s per model
const MIN_INTERVAL_MS = 4500;
let rrIndex = 0;

function pickModel(preferred?: string): ModelConfig {
  if (preferred) {
    const found = MODEL_POOL.find((m) => m.id === preferred);
    if (found) return found;
  }
  const now = Date.now();
  const readyAt = (m: ModelConfig) =>
    Math.max(m.lastCallAt + MIN_INTERVAL_MS, m.cooldownUntil, now);

  const available = MODEL_POOL.filter((m) => m.cooldownUntil <= now);
  const candidates = available.length > 0 ? available : MODEL_POOL;

  // Prefer the model ready soonest; ties follow MODEL_POOL order (gemini-3.1-flash-lite first)
  let best = candidates[0];
  let bestReady = readyAt(best);
  for (let i = 1; i < candidates.length; i++) {
    const candidateReady = readyAt(candidates[i]);
    if (candidateReady < bestReady) {
      best = candidates[i];
      bestReady = candidateReady;
    }
  }
  return best;
}

function scheduleModelSlot(m: ModelConfig): Promise<void> {
  const next = m.tail.then(async () => {
    const now = Date.now();
    const readyAt = Math.max(m.lastCallAt + MIN_INTERVAL_MS, m.cooldownUntil);
    const wait = readyAt - now;
    if (wait > 0) {
      await new Promise((r) => setTimeout(r, wait));
    }
    m.lastCallAt = Date.now();
  });
  m.tail = next.catch(() => {});
  return next;
}

function logLine(msg: string) {
  const line = `[${new Date().toISOString().slice(11, 19)}] ${msg}`;
  console.log(line);
  try {
    fs.mkdirSync(path.resolve(process.cwd(), '.scratch'), { recursive: true });
    fs.appendFileSync(
      path.resolve(process.cwd(), '.scratch/gemini-run.log'),
      line + '\n',
    );
  } catch {}
}

export async function callGeminiJson(opts: {
  ai: GoogleGenAI;
  prompt: string;
  schema: Record<string, any>;
  label: string;
  model?: string;
  timeoutMs?: number;
}): Promise<string> {
  const { ai, prompt, schema, label, model, timeoutMs = 60_000 } = opts;

  for (let attempt = 1; attempt <= 6; attempt++) {
    const m = pickModel(attempt === 1 ? model : undefined);
    await scheduleModelSlot(m);
    const t0 = Date.now();
    logLine(
      `→ START ${label} (attempt ${attempt}, model=${m.id}, promptChars=${prompt.length})`,
    );
    try {
      const interaction = await Promise.race([
        ai.interactions.create({
          model: m.id as any,
          input: prompt,
          ...(m.thinkingMinimal
            ? { generation_config: { thinking_level: 'minimal' } }
            : {}),
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Timeout after ${timeoutMs}ms (${label})`)),
            timeoutMs,
          ),
        ),
      ]);

      const rawText =
        (interaction as any).output_text ??
        (interaction as any).outputs?.[(interaction as any).outputs?.length - 1]
          ?.text ??
        '';
      logLine(
        `✓ OK ${label} [${m.id}] in ${Date.now() - t0}ms (chars=${rawText.length})`,
      );
      if (rawText) return rawText;
      throw new Error(`Empty response (${label})`);
    } catch (err: any) {
      const msg = String(err?.message || err);
      logLine(
        `✗ ERR ${label} [${m.id}] in ${Date.now() - t0}ms: ${msg.slice(0, 160)}`,
      );
      const retrySecMatch = msg.match(/retry in (\d+(?:\.\d+)?)s/i);
      const isDailyQuota = /requests per day|\d+h\d+m/i.test(msg);
      const cooldownMs = isDailyQuota
        ? 12 * 3600_000
        : retrySecMatch
          ? Math.ceil(Number(retrySecMatch[1]) * 1000) + 1500
          : /503|429|timeout/i.test(msg)
            ? 90_000
            : 5000;
      m.cooldownUntil = Date.now() + cooldownMs;

      if (attempt === 6) throw err;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }

  throw new Error(`Unreachable (${label})`);
}
