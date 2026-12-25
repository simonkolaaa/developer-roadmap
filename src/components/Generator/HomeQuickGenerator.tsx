import React, { useState } from 'react';
import { ArrowRight, Bot, Layers, Loader2, Sparkles } from 'lucide-react';
import {
  createBlankCustomRoadmap,
  saveCustomRoadmap,
} from '../../lib/custom-roadmaps';
import type { CustomRoadmapPayload } from '../../lib/roadmap-schema';
import { localizePath, t, type Lang } from '../../i18n/ui';

type QuickTab = 'gemini' | 'manual';

export const HomeQuickGenerator: React.FC<{ lang?: Lang }> = ({
  lang = 'it',
}) => {
  const isEn = lang === 'en';
  const [tab, setTab] = useState<QuickTab>('gemini');
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>(
    'intermediate',
  );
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
    if (topic.trim().length < 2) {
      setError(
        isEn
          ? 'Enter a topic or role (min 2 characters).'
          : 'Inserisci un argomento o ruolo (almeno 2 caratteri).',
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
            'Generation error',
        );
      }
      openSaved(data as CustomRoadmapPayload);
    } catch (err: any) {
      setError(err?.message || String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="border-b border-white/[0.08] bg-[#090A14] py-12 md:py-14">
      <div className="container">
        <div className="surface-card p-5 sm:p-7">
          {/* Compact single-row header with Studio CTA aligned right */}
          <div className="mb-5 flex flex-col items-start justify-between gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
            <div>
              <span className="font-mono text-[10px] font-semibold tracking-[0.22em] text-cyan-400 uppercase">
                // 02 · {isEn ? 'CUSTOM BUILDER' : 'CREA MAPPA'}
              </span>
              <h2 className="font-space-grotesk mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
                {t(lang, 'gen.title')}
              </h2>
            </div>

            <a
              href={localizePath('/ai', lang)}
              data-astro-prefetch="hover"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-violet-400/50 hover:bg-violet-500/15"
            >
              <span>
                {isEn ? 'Full Visual Studio' : 'Studio Visuale Completo'}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
            </a>
          </div>

          {/* Only Gemini AI & Manual in Home (Ollama lives in /ai) */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setTab('gemini');
                  setError(null);
                }}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                  tab === 'gemini'
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-white'
                    : 'border-white/[0.08] bg-[#0F1120] text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                <span>{t(lang, 'gen.tab.gemini')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTab('manual');
                  setError(null);
                }}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                  tab === 'manual'
                    ? 'border-violet-400/50 bg-violet-500/15 text-white'
                    : 'border-white/[0.08] bg-[#0F1120] text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5 text-violet-300" />
                <span>{t(lang, 'gen.tab.manual')}</span>
              </button>
            </div>

            {tab === 'gemini' && (
              <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 font-mono text-[10px] text-slate-400">
                {t(lang, 'gen.aiNotice')}
              </span>
            )}
          </div>

          <form
            onSubmit={tab === 'gemini' ? handleGeminiCreate : handleManualCreate}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className={tab === 'manual' ? 'sm:col-span-9' : 'sm:col-span-6'}>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  maxLength={120}
                  autoComplete="off"
                  placeholder={t(lang, 'gen.topicPlaceholder')}
                  className="min-h-[44px] w-full rounded-xl border border-white/[0.12] bg-[#090A14] px-4 py-2.5 text-base text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              {tab === 'gemini' && (
                <div className="sm:col-span-3">
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as any)}
                    className="min-h-[44px] w-full rounded-xl border border-white/[0.12] bg-[#090A14] px-3 py-2.5 text-base text-slate-200 focus:border-cyan-400 focus:outline-none"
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
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500 disabled:opacity-60"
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
                          ? 'Create Map'
                          : 'Crea Mappa'
                        : t(lang, 'gen.generate')}
                  </span>
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
              >
                {error}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
};
