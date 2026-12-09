import React, { useState } from 'react';
import { ArrowRight, Bot, Cpu, Layers, Loader2, Sparkles } from 'lucide-react';
import {
  createBlankCustomRoadmap,
  makeCustomId,
  saveCustomRoadmap,
  slugifyCustom,
} from '../../lib/custom-roadmaps';
import type {
  CustomRoadmapPayload,
  RoadmapContentMap,
  RoadmapSection,
} from '../../lib/roadmap-schema';
import { localizePath, t, type Lang } from '../../i18n/ui';

type QuickTab = 'manual' | 'gemini' | 'ollama';

export const HomeQuickGenerator: React.FC<{ lang?: Lang }> = ({
  lang = 'it',
}) => {
  const isEn = lang === 'en';
  const [tab, setTab] = useState<QuickTab>('gemini');
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>(
    'intermediate',
  );
  const [ollamaUrl, setOllamaUrl] = useState(
    (import.meta as any).env?.PUBLIC_OLLAMA_URL || 'http://localhost:11434',
  );
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openSaved = (payload: CustomRoadmapPayload) => {
    const saved = saveCustomRoadmap(payload);
    window.location.href = `${localizePath('/my-roadmap', lang)}?id=${encodeURIComponent(saved.id)}`;
  };

  const handleManualCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = topic.trim() || (isEn ? 'My Custom Roadmap' : 'Nuova Roadmap');
    const draft = createBlankCustomRoadmap(clean, clean);
    openSaved(draft);
  };

  const handleGeminiCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setError(
        isEn
          ? 'Enter a topic or role first.'
          : 'Inserisci un argomento o un ruolo.',
      );
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/generate-roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim(), level, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          (lang === 'en' ? data.messageEn : data.messageIt) ||
            data.error ||
            'Error generating roadmap',
        );
      }
      openSaved(data as CustomRoadmapPayload);
    } catch (err: any) {
      setError(err?.message || String(err));
    } finally {
      setLoading(false);
    }
  };

  const loadOllamaModels = async () => {
    setError(null);
    try {
      const base = ollamaUrl.replace(/\/$/, '');
      const res = await fetch(`${base}/api/tags`);
      if (!res.ok) throw new Error('Ollama unreachable');
      const data = await res.json();
      const names: string[] = Array.isArray(data?.models)
        ? data.models.map((m: any) => String(m.name)).filter(Boolean)
        : [];
      setOllamaModels(names);
      if (names.length > 0 && !selectedModel) {
        setSelectedModel(names[0]);
      }
    } catch {
      setError(
        isEn
          ? 'Ollama is offline. Run `OLLAMA_ORIGINS=* ollama serve` on your PC.'
          : 'Ollama non raggiungibile. Avvia sul tuo PC: `OLLAMA_ORIGINS=* ollama serve`.',
      );
    }
  };

  const handleOllamaCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setError(
        isEn ? 'Enter a topic first.' : 'Inserisci prima un argomento.',
      );
      return;
    }
    const model = selectedModel || ollamaModels[0];
    if (!model) {
      setError(
        isEn
          ? 'Load Ollama models first.'
          : 'Carica prima un modello Ollama disponibile.',
      );
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const base = ollamaUrl.replace(/\/$/, '');
      const prompt = `Create a structured developer learning roadmap as strict JSON for "${topic.trim()}" (level: ${level}). Output keys: titleIt, titleEn, briefIt, briefEn, sections (3-5 items with id, titleIt, titleEn, topics: 2-4 items with id, titleIt, titleEn, bodyIt, bodyEn).`;
      const res = await fetch(`${base}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, prompt, format: 'json', stream: false }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const parsed = JSON.parse(data.response || '{}');
      const sections: RoadmapSection[] = [];
      const content: RoadmapContentMap = {};

      for (const sec of Array.isArray(parsed.sections) ? parsed.sections : []) {
        const topics = [];
        for (const top of Array.isArray(sec.topics) ? sec.topics : []) {
          const tid = slugifyCustom(top.id || top.titleEn || top.titleIt || 'node');
          topics.push({
            id: tid,
            title: {
              it: String(top.titleIt || top.titleEn || tid),
              en: String(top.titleEn || top.titleIt || tid),
            },
            children: [],
          });
          content[tid] = {
            it: { body: String(top.bodyIt || top.bodyEn || '') },
            en: { body: String(top.bodyEn || top.bodyIt || '') },
            links: [],
          };
        }
        if (topics.length > 0) {
          sections.push({
            id: slugifyCustom(sec.id || sec.titleEn || 'section'),
            title: {
              it: String(sec.titleIt || sec.titleEn || 'Sezione'),
              en: String(sec.titleEn || sec.titleIt || 'Section'),
            },
            topics,
          });
        }
      }

      if (sections.length === 0) {
        throw new Error(
          isEn ? 'Invalid JSON output from Ollama.' : 'Risposta JSON non valida da Ollama.',
        );
      }

      const payload: CustomRoadmapPayload = {
        id: makeCustomId(),
        slug: slugifyCustom(topic),
        frontmatter: {
          title: {
            it: String(parsed.titleIt || topic.trim()),
            en: String(parsed.titleEn || topic.trim()),
          },
          brief: {
            it: String(parsed.briefIt || topic.trim()),
            en: String(parsed.briefEn || topic.trim()),
          },
          description: {
            it: String(parsed.briefIt || topic.trim()),
            en: String(parsed.briefEn || topic.trim()),
          },
          group: 'Percorsi Personali',
          otherGroups: [],
          type: 'skill',
          order: 999,
          source: 'ai',
          isNew: true,
          related: [],
          faqs: [],
        },
        tree: { sections },
        content,
      };
      openSaved(payload);
    } catch (err: any) {
      setError(err?.message || String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      className="py-14 md:py-16"
      style={{
        background: 'var(--color-bg)',
        borderTop: '1px solid rgba(139,92,246,0.1)',
      }}
    >
      <div className="container">
        <div
          className="rounded-2xl border p-6 sm:p-8"
          style={{
            background: '#12122A',
            borderColor: 'rgba(139,92,246,0.2)',
          }}
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-violet-500/15 pb-5">
            <div>
              <span className="font-mono text-[10px] tracking-[0.28em] text-cyan-400 uppercase">
                // 03 . {isEn ? 'CUSTOM BUILDER' : 'CREA MAPPA'}
              </span>
              <h2 className="font-space-grotesk mt-1.5 text-xl font-bold tracking-tight text-slate-100 sm:text-2xl">
                {t(lang, 'gen.title')}
              </h2>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                {t(lang, 'gen.subtitle')}
              </p>
            </div>

            <a
              href={localizePath('/ai', lang)}
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 font-mono text-[11px] font-semibold text-violet-200 transition-colors hover:border-cyan-400/50 hover:text-white"
            >
              <span>{isEn ? 'Full Visual Studio' : 'Studio Visuale Completo'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* Tabs */}
          <div className="mb-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setTab('gemini');
                setError(null);
              }}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === 'gemini'
                  ? 'border-cyan-400/60 bg-cyan-500/15 text-white'
                  : 'border-violet-500/20 bg-[#0D0D1F] text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              <span>{t(lang, 'gen.tab.gemini')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('ollama');
                setError(null);
              }}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === 'ollama'
                  ? 'border-violet-400/60 bg-violet-500/15 text-white'
                  : 'border-violet-500/20 bg-[#0D0D1F] text-slate-400 hover:text-white'
              }`}
            >
              <Cpu className="h-3.5 w-3.5 text-violet-400" />
              <span>{t(lang, 'gen.tab.ollama')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('manual');
                setError(null);
              }}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === 'manual'
                  ? 'border-violet-400/60 bg-violet-500/15 text-white'
                  : 'border-violet-500/20 bg-[#0D0D1F] text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-slate-300" />
              <span>{t(lang, 'gen.tab.manual')}</span>
            </button>
          </div>

          <form
            onSubmit={
              tab === 'gemini'
                ? handleGeminiCreate
                : tab === 'ollama'
                  ? handleOllamaCreate
                  : handleManualCreate
            }
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className={tab === 'manual' ? 'sm:col-span-9' : 'sm:col-span-6'}>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={t(lang, 'gen.topicPlaceholder')}
                  className="w-full rounded-xl border border-violet-500/25 bg-[#0D0D1F] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              {tab !== 'manual' && (
                <div className="sm:col-span-3">
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as any)}
                    className="w-full rounded-xl border border-violet-500/25 bg-[#0D0D1F] px-3 py-2.5 text-sm text-slate-200 focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="beginner">{t(lang, 'gen.level.beginner')}</option>
                    <option value="intermediate">{t(lang, 'gen.level.intermediate')}</option>
                    <option value="advanced">{t(lang, 'gen.level.advanced')}</option>
                  </select>
                </div>
              )}

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
                  style={{
                    background: 'linear-gradient(135deg, #7C3AED, #0891B2)',
                  }}
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                  <span>
                    {loading
                      ? t(lang, 'gen.generating')
                      : tab === 'manual'
                        ? isEn
                          ? 'Create'
                          : 'Crea Mappa'
                        : t(lang, 'gen.generate')}
                  </span>
                </button>
              </div>
            </div>

            {tab === 'ollama' && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-violet-500/15 bg-[#0D0D1F] p-3 text-xs">
                <input
                  type="text"
                  value={ollamaUrl}
                  onChange={(e) => setOllamaUrl(e.target.value)}
                  className="flex-1 rounded-lg border border-violet-500/20 bg-[#12122A] px-3 py-1.5 font-mono text-xs text-slate-200 focus:outline-none"
                  aria-label="Ollama URL"
                />
                <button
                  type="button"
                  onClick={loadOllamaModels}
                  className="cursor-pointer rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-violet-200 hover:bg-violet-500/20"
                >
                  {t(lang, 'gen.ollamaRefresh')}
                </button>
                {ollamaModels.length > 0 && (
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="rounded-lg border border-violet-500/20 bg-[#12122A] px-3 py-1.5 font-mono text-xs text-cyan-300 focus:outline-none"
                  >
                    {ollamaModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {error && (
              <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
};
