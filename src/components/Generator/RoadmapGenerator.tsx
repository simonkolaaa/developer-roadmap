import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bot,
  Check,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  Layers,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import type { CustomRoadmapPayload } from '../../lib/roadmap-schema';
import {
  createBlankCustomRoadmap,
  exportRoadmapAsJson,
  makeCustomId,
  parseImportedRoadmapJson,
  saveCustomRoadmap,
  slugifyCustom,
} from '../../lib/custom-roadmaps';
import { localizePath, t, type Lang } from '../../i18n/ui';
import { pushLocalStateToCloud } from '../../lib/cloud-sync';
import { RoadmapRenderer } from '../Roadmap/RoadmapRenderer';

export interface TemplateOption {
  slug: string;
  title: string;
}

export interface RoadmapGeneratorProps {
  lang: Lang;
  compact?: boolean;
  templates?: TemplateOption[];
}

type ProviderTab = 'manual' | 'gemini' | 'ollama';

const OLLAMA_JSON_SCHEMA = {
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
                bodyIt: { type: 'string' },
                bodyEn: { type: 'string' },
              },
              required: ['id', 'titleIt', 'titleEn', 'bodyIt', 'bodyEn'],
            },
          },
        },
        required: ['id', 'titleIt', 'titleEn', 'topics'],
      },
    },
  },
  required: ['titleIt', 'titleEn', 'briefIt', 'briefEn', 'sections'],
};

export function RoadmapGenerator({
  lang,
  compact = false,
  templates = [],
}: RoadmapGeneratorProps) {
  const [activeTab, setActiveTab] = useState<ProviderTab>('manual');
  const [draft, setDraft] = useState<CustomRoadmapPayload>(() =>
    createBlankCustomRoadmap(undefined, undefined, 'draft-roadmap'),
  );

  // AI prompt state
  const [topicInput, setTopicInput] = useState('');
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>(
    'intermediate',
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Ollama state
  const defaultOllama =
    (import.meta as any).env?.PUBLIC_OLLAMA_URL || 'http://localhost:11434';
  const [ollamaUrl, setOllamaUrl] = useState<string>(defaultOllama);
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [ollamaStatus, setOllamaStatus] = useState<
    'idle' | 'checking' | 'ready' | 'offline'
  >('idle');

  // Editor selection state for Manual tab
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [editingTopicId, setEditingTopicId] = useState<string>(
    () => draft.tree.sections[0]?.topics[0]?.id || '',
  );
  const [selectedTemplate, setSelectedTemplate] = useState('');

  // Persistence feedback
  const [savedNotice, setSavedNotice] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [authUser, setAuthUser] = useState<{
    id: string;
    email: string;
    displayName: string;
  } | null>(null);
  const [ollamaCopied, setOllamaCopied] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const draftRef = useRef(draft);
  const ollamaCorsCmd = 'OLLAMA_ORIGINS=* ollama serve';

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    setHydrated(true);
    const readAuth = () => {
      const w = window as Window & {
        __devRoadmapsAuthUser?: {
          id: string;
          email: string;
          displayName: string;
        } | null;
      };
      setAuthUser(w.__devRoadmapsAuthUser ?? null);
    };
    readAuth();
    window.addEventListener('dev-roadmaps:auth-changed', readAuth);
    return () => window.removeEventListener('dev-roadmaps:auth-changed', readAuth);
  }, []);

  const checkOllama = async () => {
    setOllamaStatus('checking');
    try {
      const clean = ollamaUrl.replace(/\/$/, '');
      const res = await fetch(`${clean}/api/tags`);
      if (!res.ok) throw new Error('Ollama unreachable');
      const data = await res.json();
      const names: string[] = Array.isArray(data?.models)
        ? data.models.map((m: any) => String(m.name)).filter(Boolean)
        : [];
      setOllamaModels(names);
      if (names.length > 0 && !names.includes(selectedModel)) {
        setSelectedModel(names[0]);
      }
      setOllamaStatus(names.length > 0 ? 'ready' : 'offline');
    } catch {
      setOllamaModels([]);
      setOllamaStatus('offline');
    }
  };

  useEffect(() => {
    if (activeTab === 'ollama' && ollamaStatus === 'idle') {
      checkOllama();
    }
  }, [activeTab]);

  const handleGenerateGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicInput.trim()) {
      setErrorMsg(
        lang === 'en'
          ? 'Please enter a topic first.'
          : 'Inserisci prima un argomento.',
      );
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/generate-roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topicInput.trim(), level, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          lang === 'en'
            ? data.messageEn || data.error || 'Generation failed'
            : data.messageIt || data.error || 'Generazione fallita',
        );
      }
      setDraft(data as CustomRoadmapPayload);
      setActiveSectionIdx(0);
      setEditingTopicId(data.tree?.sections?.[0]?.topics?.[0]?.id || '');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateOllama = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicInput.trim()) {
      setErrorMsg(
        lang === 'en'
          ? 'Please enter a topic first.'
          : 'Inserisci prima un argomento.',
      );
      return;
    }
    if (!selectedModel) {
      setErrorMsg(
        lang === 'en'
          ? 'Select an Ollama model or refresh.'
          : 'Seleziona un modello Ollama o aggiorna la lista.',
      );
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const clean = ollamaUrl.replace(/\/$/, '');
      const prompt = `Create a structured bilingual (Italian and English) developer roadmap for "${topicInput.trim()}" (level: ${level}, primary UI language: ${lang === 'en' ? 'English' : 'Italian'}).
Return ONLY valid JSON matching the schema with 4-5 sections and 3 topics each.

MANDATORY EDITORIAL FORMAT for every topic's "bodyIt" and "bodyEn" (3-6 clear sentences split into 2-3 short paragraphs separated by "\\n\\n", no fluff, never ending with ":"):
1. First sentence (Immediate definition from title): always start by explicitly defining the topic title and expanding any acronym (e.g. "SQL (Structured Query Language) è...", "Docker è..."; in EN "SQL (Structured Query Language) is...", "Docker is...").
2. Next 1-2 sentences (Purpose & problem solved): clearly state what it is used for ("Si usa per..." / "It is used to...").
3. Final short paragraph (In practice / Key concepts): explain how it works in real-world engineering and which core concepts or tools it involves.`;

      const res = await fetch(`${clean}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          stream: false,
          format: OLLAMA_JSON_SCHEMA,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (!res.ok) {
        throw new Error(`Ollama HTTP ${res.status}`);
      }
      const data = await res.json();
      const rawContent = String(data?.message?.content || '').trim();
      const stripped = rawContent
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const parsed = JSON.parse(stripped);

      const used = new Set<string>();
      const uniq = (b: string) => {
        let id = slugifyCustom(b);
        while (used.has(id)) id += '-x';
        used.add(id);
        return id;
      };

      const content: CustomRoadmapPayload['content'] = {};
      const sections: CustomRoadmapPayload['tree']['sections'] = (
        parsed.sections || []
      ).map((sec: any) => ({
        id: uniq(sec.id || sec.titleEn || 'section'),
        title: {
          it: String(sec.titleIt || sec.titleEn || 'Sezione'),
          en: String(sec.titleEn || sec.titleIt || 'Section'),
        },
        topics: (sec.topics || []).map((top: any) => {
          const tid = uniq(top.id || top.titleEn || 'topic');
          content[tid] = {
            it: { body: String(top.bodyIt || top.bodyEn || top.titleIt || tid) },
            en: { body: String(top.bodyEn || top.bodyIt || top.titleEn || tid) },
            links: [],
          };
          return {
            id: tid,
            title: {
              it: String(top.titleIt || top.titleEn || tid),
              en: String(top.titleEn || top.titleIt || tid),
            },
            children: [],
          };
        }),
      }));

      const nextPayload: CustomRoadmapPayload = {
        id: makeCustomId(),
        slug: slugifyCustom(topicInput),
        frontmatter: {
          title: {
            it: String(parsed.titleIt || topicInput),
            en: String(parsed.titleEn || topicInput),
          },
          brief: {
            it: String(parsed.briefIt || topicInput),
            en: String(parsed.briefEn || topicInput),
          },
          description: {
            it: String(parsed.briefIt || topicInput),
            en: String(parsed.briefEn || topicInput),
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

      setDraft(nextPayload);
      setActiveSectionIdx(0);
      setEditingTopicId(sections[0]?.topics[0]?.id || '');
    } catch (err: any) {
      setErrorMsg(
        `${lang === 'en' ? 'Ollama error' : 'Errore Ollama'}: ${err?.message || err}`,
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // Manual Editor Actions
  const handleCloneTemplate = async (slug: string) => {
    setSelectedTemplate(slug);
    if (!slug) return;
    try {
      const res = await fetch(`/${slug}.json`);
      if (!res.ok) return;
      const data = await res.json();
      const cloned: CustomRoadmapPayload = {
        id: makeCustomId(),
        slug: `${slug}-custom`,
        frontmatter: {
          ...data.frontmatter,
          title: {
            it: `${data.frontmatter.title.it} (Copia)`,
            en: `${data.frontmatter.title.en} (Copy)`,
          },
          source: 'custom',
        },
        tree: data.tree,
        content: data.content,
      };
      setDraft(cloned);
      setActiveSectionIdx(0);
      setEditingTopicId(cloned.tree.sections[0]?.topics[0]?.id || '');
    } catch {
      // ignore fetch error
    }
  };

  const addSection = () => {
    const idx = draft.tree.sections.length + 1;
    const secId = `sec-${idx}-${Date.now().toString(36)}`;
    const topId = `topic-${idx}-${Date.now().toString(36)}`;
    setDraft((prev) => ({
      ...prev,
      tree: {
        sections: [
          ...prev.tree.sections,
          {
            id: secId,
            title: {
              it: `${idx}. Nuova Sezione`,
              en: `${idx}. New Section`,
            },
            topics: [
              {
                id: topId,
                title: { it: 'Nuovo Argomento', en: 'New Topic' },
                children: [],
              },
            ],
          },
        ],
      },
      content: {
        ...prev.content,
        [topId]: {
          it: { body: 'Spiegazione dell’argomento.' },
          en: { body: 'Topic explanation.' },
          links: [],
        },
      },
    }));
    setActiveSectionIdx(draft.tree.sections.length);
    setEditingTopicId(topId);
  };

  const addTopicToSection = (secIdx: number) => {
    const topId = `node-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    setDraft((prev) => {
      const nextSections = [...prev.tree.sections];
      const sec = nextSections[secIdx];
      if (!sec) return prev;
      nextSections[secIdx] = {
        ...sec,
        topics: [
          ...sec.topics,
          {
            id: topId,
            title: { it: 'Nuovo Nodo', en: 'New Node' },
            children: [],
          },
        ],
      };
      return {
        ...prev,
        tree: { sections: nextSections },
        content: {
          ...prev.content,
          [topId]: {
            it: { body: 'Descrizione del nodo.' },
            en: { body: 'Node description.' },
            links: [],
          },
        },
      };
    });
    setEditingTopicId(topId);
  };

  const moveSection = (secIdx: number, dir: -1 | 1) => {
    const target = secIdx + dir;
    if (target < 0 || target >= draft.tree.sections.length) return;
    setDraft((prev) => {
      const arr = [...prev.tree.sections];
      [arr[secIdx], arr[target]] = [arr[target], arr[secIdx]];
      return { ...prev, tree: { sections: arr } };
    });
    setActiveSectionIdx(target);
  };

  const removeTopic = (secIdx: number, topicId: string) => {
    setDraft((prev) => {
      const nextSections = prev.tree.sections.map((s, idx) =>
        idx === secIdx && s.topics.length > 1
          ? { ...s, topics: s.topics.filter((t) => t.id !== topicId) }
          : s,
      );
      return { ...prev, tree: { sections: nextSections } };
    });
  };

  const handleSave = () => {
    if (!authUser?.id) {
      window.dispatchEvent(
        new CustomEvent('dev-roadmaps:open-auth', {
          detail: {
            mode: 'signin',
            reason: t(lang, 'my.createLoginReason'),
            onAuthenticated: async (signedInUser: { id: string }) => {
              await persistDraftToCloud(signedInUser.id);
              setSavedNotice(true);
              setTimeout(() => setSavedNotice(false), 2200);
            },
          },
        }),
      );
      return;
    }
    const toSave =
      draft.id === 'draft-roadmap' ? { ...draft, id: makeCustomId() } : draft;
    const saved = saveCustomRoadmap(toSave);
    setDraft(saved);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const persistDraftToCloud = async (userId: string) => {
    setCloudNotice('saving');
    const current = draftRef.current;
    const toSave =
      current.id === 'draft-roadmap'
        ? { ...current, id: makeCustomId() }
        : current;
    const saved = saveCustomRoadmap(toSave);
    setDraft(saved);
    const res = await pushLocalStateToCloud(userId);
    if (res.ok) {
      setCloudNotice('saved');
      setTimeout(() => setCloudNotice('idle'), 2600);
    } else {
      setCloudNotice('idle');
      setErrorMsg(
        res.error ||
          (lang === 'en'
            ? 'Could not sync to cloud. Map was saved locally.'
            : 'Impossibile salvare in Cloud ora. La mappa è comunque salvata in locale.'),
      );
    }
  };

  const handleSaveCloud = async () => {
    setErrorMsg(null);
    if (authUser?.id) {
      await persistDraftToCloud(authUser.id);
      return;
    }
    window.dispatchEvent(
      new CustomEvent('dev-roadmaps:open-auth', {
        detail: {
          mode: 'signin',
          reason: t(lang, 'gen.cloudLoginReason'),
          onAuthenticated: async (signedInUser: { id: string }) => {
            await persistDraftToCloud(signedInUser.id);
          },
        },
      }),
    );
  };

  const handleExportJson = () => {
    const json = exportRoadmapAsJson(draft);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draft.slug || 'roadmap'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const imported = parseImportedRoadmapJson(raw);
      setDraft(imported);
      setActiveSectionIdx(0);
      setEditingTopicId(imported.tree.sections[0]?.topics[0]?.id || '');
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(
        lang === 'en'
          ? 'Invalid roadmap JSON file.'
          : 'File JSON della roadmap non valido.',
      );
    }
    e.target.value = '';
  };

  const currentSection = draft.tree.sections[activeSectionIdx] ?? draft.tree.sections[0];
  const currentTopic = useMemo(() => {
    for (const s of draft.tree.sections) {
      const f = s.topics.find((top) => top.id === editingTopicId);
      if (f) return f;
    }
    return currentSection?.topics[0] ?? null;
  }, [draft, editingTopicId, currentSection]);

  const currentEntry = currentTopic ? draft.content[currentTopic.id] : undefined;

  return (
    <section
      className={
        compact
          ? 'surface-card my-16 rounded-3xl p-6 shadow-[0_25px_90px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:p-10'
          : 'space-y-8'
      }
      data-testid="roadmap-generator"
      data-hydrated={hydrated ? 'true' : 'false'}
    >
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 font-mono text-[10px] font-bold tracking-[0.2em] text-cyan-300 uppercase">
            <Sparkles className="h-3 w-3" />
            <span>{t(lang, 'gen.badge')}</span>
          </div>
          {compact ? (
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {t(lang, 'gen.title')}
            </h2>
          ) : (
            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              {t(lang, 'gen.title')}
            </h1>
          )}
          <p className="mt-2 max-w-2xl text-sm text-zinc-400 sm:text-base">
            {t(lang, 'gen.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            data-testid="gen-save-btn"
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 font-mono text-xs font-bold tracking-wider text-white uppercase shadow-lg transition-transform hover:scale-[1.02]"
          >
            {savedNotice ? (
              <Check className="h-3.5 w-3.5" />
            ) : authUser ? (
              <Save className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            <span>{savedNotice ? t(lang, 'gen.saved') : t(lang, 'gen.save')}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveCloud}
            disabled={cloudNotice === 'saving'}
            data-testid="gen-cloud-save-btn"
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-4 py-2.5 font-mono text-xs font-bold tracking-wider text-cyan-200 uppercase transition-colors hover:border-cyan-300 hover:bg-cyan-500/25 hover:text-white disabled:opacity-60"
          >
            {cloudNotice === 'saving' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : cloudNotice === 'saved' ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : authUser ? (
              <Cloud className="h-3.5 w-3.5 text-cyan-300" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-cyan-300" />
            )}
            <span>
              {cloudNotice === 'saving'
                ? t(lang, 'gen.savingCloud')
                : cloudNotice === 'saved'
                  ? t(lang, 'gen.savedCloud')
                  : t(lang, 'gen.saveCloud')}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 font-mono text-xs font-semibold text-zinc-200 hover:border-violet-400/50 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t(lang, 'gen.exportJson')}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 font-mono text-xs font-semibold text-zinc-200 hover:border-violet-400/50 hover:text-white"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{t(lang, 'gen.importJson')}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportJson}
            className="hidden"
          />

          {compact && (
            <a
              href={localizePath('/ai', lang)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-400/10 px-4 py-2.5 font-mono text-xs font-bold text-cyan-300 hover:bg-cyan-400/20"
            >
              <span>Studio</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="tab-manual"
          onClick={() => {
            setActiveTab('manual');
            setErrorMsg(null);
          }}
          className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl border px-4 py-2.5 font-mono text-xs font-bold uppercase transition-all ${
            activeTab === 'manual'
              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
              : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white'
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          <span>{t(lang, 'gen.tab.manual')}</span>
        </button>

        <button
          type="button"
          data-testid="tab-gemini"
          onClick={() => {
            setActiveTab('gemini');
            setErrorMsg(null);
          }}
          className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl border px-4 py-2.5 font-mono text-xs font-bold uppercase transition-all ${
            activeTab === 'gemini'
              ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
              : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white'
          }`}
        >
          <Bot className="h-3.5 w-3.5" />
          <span>{t(lang, 'gen.tab.gemini')}</span>
        </button>

        <button
          type="button"
          data-testid="toggle-advanced-options"
          aria-expanded={showAdvanced || activeTab === 'ollama'}
          onClick={() => {
            const next = !showAdvanced;
            setShowAdvanced(next);
            if (!next && activeTab === 'ollama') {
              setActiveTab('manual');
            }
            setErrorMsg(null);
          }}
          className="ml-auto inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-2.5 font-mono text-xs font-medium text-zinc-400 transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
        >
          <span>
            {lang === 'en' ? 'Advanced options' : 'Opzioni avanzate'}
          </span>
        </button>

        {(showAdvanced || activeTab === 'ollama') && (
          <button
            type="button"
            data-testid="tab-ollama"
            onClick={() => {
              setActiveTab('ollama');
              setErrorMsg(null);
            }}
            className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl border px-4 py-2.5 font-mono text-xs font-bold uppercase transition-all ${
              activeTab === 'ollama'
                ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white'
            }`}
          >
            <Laptop className="h-3.5 w-3.5" />
            <span>{t(lang, 'gen.tab.ollama')}</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: MANUAL EDITOR */}
      {activeTab === 'manual' && (
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Roadmap meta + sections list */}
          <div className="space-y-4 rounded-2xl border border-white/10 bg-black/40 p-5 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const fresh = createBlankCustomRoadmap();
                  setDraft(fresh);
                  setActiveSectionIdx(0);
                  setEditingTopicId(fresh.tree.sections[0].topics[0].id);
                }}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[11px] font-bold text-zinc-200 hover:border-cyan-400"
              >
                {t(lang, 'gen.blankTemplate')}
              </button>

              {templates.length > 0 && (
                <select
                  value={selectedTemplate}
                  onChange={(e) => handleCloneTemplate(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-white/[0.12] bg-[#0F1120] px-3 py-2 text-base text-zinc-200 focus:border-cyan-400 focus:outline-none"
                >
                  <option value="">{t(lang, 'gen.cloneTemplate')}...</option>
                  {templates.map((tpl) => (
                    <option key={tpl.slug} value={tpl.slug}>
                      {tpl.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] text-zinc-400 uppercase">
                {lang === 'en' ? 'Roadmap Title' : 'Titolo Roadmap'} ({lang.toUpperCase()})
              </label>
              <input
                type="text"
                data-testid="manual-title-input"
                value={draft.frontmatter.title[lang]}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    slug: slugifyCustom(val),
                    frontmatter: {
                      ...prev.frontmatter,
                      title: { ...prev.frontmatter.title, [lang]: val },
                    },
                  }));
                }}
                className="min-h-[44px] w-full rounded-xl border border-white/[0.12] bg-[#0F1120] px-3.5 py-2 text-base text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="border-t border-white/10 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold text-zinc-400 uppercase">
                  {lang === 'en' ? 'Sections & Nodes' : 'Sezioni e Nodi'}
                </span>
                <button
                  type="button"
                  onClick={addSection}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-purple-600/30 px-2.5 py-1 font-mono text-[10px] font-bold text-purple-200 hover:bg-purple-600/50"
                >
                  <Plus className="h-3 w-3" />
                  {t(lang, 'gen.addSection')}
                </button>
              </div>

              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {draft.tree.sections.map((sec, sIdx) => (
                  <div
                    key={sec.id}
                    className={`rounded-xl border p-3 ${
                      sIdx === activeSectionIdx
                        ? 'border-cyan-400/50 bg-cyan-950/15'
                        : 'border-white/10 bg-[#0A0A16]'
                    }`}
                  >
                    <div className="mb-2 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={sec.title[lang]}
                        onFocus={() => setActiveSectionIdx(sIdx)}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((prev) => ({
                            ...prev,
                            tree: {
                              sections: prev.tree.sections.map((s, idx) =>
                                idx === sIdx
                                  ? { ...s, title: { ...s.title, [lang]: val } }
                                  : s,
                              ),
                            },
                          }));
                        }}
                        className="min-h-[40px] w-full rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 text-base font-bold text-white sm:min-h-[34px] sm:py-1 sm:text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => moveSection(sIdx, -1)}
                        className="cursor-pointer rounded p-1 text-zinc-400 hover:text-white"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(sIdx, 1)}
                        className="cursor-pointer rounded p-1 text-zinc-400 hover:text-white"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      {sec.topics.map((top) => (
                        <div
                          key={top.id}
                          className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs ${
                            editingTopicId === top.id
                              ? 'bg-purple-500/25 text-white'
                              : 'text-zinc-300 hover:bg-white/5'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSectionIdx(sIdx);
                              setEditingTopicId(top.id);
                            }}
                            className="flex-1 cursor-pointer truncate text-left"
                          >
                            • {top.title[lang]}
                          </button>
                          {sec.topics.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeTopic(sIdx, top.id)}
                              className="cursor-pointer text-zinc-500 hover:text-rose-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addTopicToSection(sIdx)}
                        className="mt-1 inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] text-cyan-400 hover:text-cyan-300"
                      >
                        <Plus className="h-3 w-3" />
                        {t(lang, 'gen.addTopic')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Active Node Editor */}
          <div className="space-y-4 rounded-2xl border border-white/10 bg-black/40 p-5 lg:col-span-7">
            {currentTopic ? (
              <>
                <div className="font-mono text-[10px] font-bold tracking-widest text-purple-300 uppercase">
                  {lang === 'en' ? 'Editing Node' : 'Modifica Nodo'}: {currentTopic.id}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-zinc-400 uppercase">
                      Titolo (IT)
                    </label>
                    <input
                      type="text"
                      value={currentTopic.title.it}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          tree: {
                            sections: prev.tree.sections.map((s) => ({
                              ...s,
                              topics: s.topics.map((top) =>
                                top.id === currentTopic.id
                                  ? { ...top, title: { ...top.title, it: val } }
                                  : top,
                              ),
                            })),
                          },
                        }));
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#090915] px-3 py-2 text-base text-white sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-zinc-400 uppercase">
                      Title (EN)
                    </label>
                    <input
                      type="text"
                      value={currentTopic.title.en}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          tree: {
                            sections: prev.tree.sections.map((s) => ({
                              ...s,
                              topics: s.topics.map((top) =>
                                top.id === currentTopic.id
                                  ? { ...top, title: { ...top.title, en: val } }
                                  : top,
                              ),
                            })),
                          },
                        }));
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#090915] px-3 py-2 text-base text-white sm:text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-zinc-400 uppercase">
                      Spiegazione (IT)
                    </label>
                    <textarea
                      rows={4}
                      value={currentEntry?.it.body || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          content: {
                            ...prev.content,
                            [currentTopic.id]: {
                              ...(prev.content[currentTopic.id] || {
                                it: { body: '' },
                                en: { body: '' },
                                links: [],
                              }),
                              it: { body: val },
                            },
                          },
                        }));
                      }}
                      className="w-full rounded-xl border border-white/15 bg-[#090915] p-3 text-base text-white sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-zinc-400 uppercase">
                      Explanation (EN)
                    </label>
                    <textarea
                      rows={4}
                      value={currentEntry?.en.body || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          content: {
                            ...prev.content,
                            [currentTopic.id]: {
                              ...(prev.content[currentTopic.id] || {
                                it: { body: '' },
                                en: { body: '' },
                                links: [],
                              }),
                              en: { body: val },
                            },
                          },
                        }));
                      }}
                      className="w-full rounded-xl border border-white/15 bg-[#090915] p-3 text-base text-white sm:text-sm"
                    />
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-zinc-500">Select a node to edit.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: GEMINI AI */}
      {activeTab === 'gemini' && (
        <form
          onSubmit={handleGenerateGemini}
          className="mb-8 space-y-4 rounded-2xl border border-violet-500/30 bg-violet-950/15 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-violet-200 uppercase">
              <Bot className="h-3 w-3" />
              {t(lang, 'gen.aiNotice')}
            </span>
            <p className="text-[11px] text-zinc-400">
              {lang === 'en' ? (
                <>
                  AI-generated output (EU AI Act). Do not enter personal data.{' '}
                  <a href={localizePath('/privacy-policy', lang)} className="text-cyan-300 hover:underline">
                    Privacy Policy
                  </a>{' '}
                  ·{' '}
                  <a href="https://github.com/simonkolaaa" target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:underline">
                    Contact Simon Kola
                  </a>
                </>
              ) : (
                <>
                  Contenuto generato da AI (EU AI Act). Non inserire dati personali nel prompt.{' '}
                  <a href={localizePath('/privacy-policy', lang)} className="text-cyan-300 hover:underline">
                    Privacy Policy
                  </a>{' '}
                  ·{' '}
                  <a href="https://github.com/simonkolaaa" target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:underline">
                    Contatta Simon Kola
                  </a>
                </>
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-7">
              <label className="mb-1.5 block font-mono text-[10px] font-bold text-zinc-300 uppercase">
                {t(lang, 'gen.topicLabel')}
              </label>
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder={t(lang, 'gen.topicPlaceholder')}
                className="min-h-[48px] w-full rounded-xl border border-white/[0.12] bg-[#090A14] px-4 py-3 text-base text-white placeholder-zinc-500 focus:border-violet-400 focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <label className="mb-1.5 block font-mono text-[10px] font-bold text-zinc-300 uppercase">
                {t(lang, 'gen.levelLabel')}
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as any)}
                className="min-h-[48px] w-full rounded-xl border border-white/[0.12] bg-[#090A14] px-4 py-3 text-base text-white focus:border-violet-400 focus:outline-none"
              >
                <option value="beginner">{t(lang, 'gen.level.beginner')}</option>
                <option value="intermediate">{t(lang, 'gen.level.intermediate')}</option>
                <option value="advanced">{t(lang, 'gen.level.advanced')}</option>
              </select>
            </div>
            <div className="flex items-end md:col-span-2">
              <button
                type="submit"
                disabled={isGenerating}
                className="min-h-[48px] w-full cursor-pointer rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-3 font-mono text-xs font-bold tracking-wider text-white uppercase disabled:opacity-50"
              >
                {isGenerating ? t(lang, 'gen.generating') : t(lang, 'gen.generate')}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: OLLAMA LOCAL */}
      {activeTab === 'ollama' && (
        <form
          onSubmit={handleGenerateOllama}
          className="mb-8 space-y-4 rounded-2xl border border-cyan-500/30 bg-cyan-950/10 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-cyan-200 uppercase">
              <Laptop className="h-3 w-3" />
              {t(lang, 'gen.aiNotice')}
            </span>
            <span className="text-[11px] text-zinc-400">
              {lang === 'en' ? (
                <>
                  Local AI assistant (EU AI Act) · runs on your PC ·{' '}
                  <a href={localizePath('/privacy-policy', lang)} className="text-cyan-300 hover:underline">
                    Privacy Policy
                  </a>{' '}
                  ·{' '}
                  <a href="https://github.com/simonkolaaa" target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:underline">
                    Contact Simon Kola
                  </a>
                </>
              ) : (
                <>
                  Assistente AI locale (EU AI Act) · gira sul tuo PC ·{' '}
                  <a href={localizePath('/privacy-policy', lang)} className="text-cyan-300 hover:underline">
                    Privacy Policy
                  </a>{' '}
                  ·{' '}
                  <a href="https://github.com/simonkolaaa" target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:underline">
                    Contatta Simon Kola
                  </a>
                </>
              )}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase ${
                ollamaStatus === 'ready'
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : ollamaStatus === 'checking'
                    ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                    : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  ollamaStatus === 'ready'
                    ? 'bg-emerald-400'
                    : ollamaStatus === 'checking'
                      ? 'animate-pulse bg-cyan-400'
                      : 'bg-rose-400'
                }`}
              />
              {ollamaStatus === 'ready'
                ? 'Online'
                : ollamaStatus === 'checking'
                  ? lang === 'en'
                    ? 'Checking...'
                    : 'Verifica...'
                  : 'Offline'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-5">
              <label className="mb-1.5 block font-mono text-[10px] font-bold text-zinc-300 uppercase">
                {t(lang, 'gen.ollamaUrl')}
              </label>
              <input
                type="text"
                value={ollamaUrl}
                onChange={(e) => setOllamaUrl(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/[0.12] bg-[#090A14] px-3.5 py-2.5 font-mono text-base text-white"
              />
            </div>
            <div className="md:col-span-5">
              <label className="mb-1.5 block font-mono text-[10px] font-bold text-zinc-300 uppercase">
                {t(lang, 'gen.ollamaModel')}
              </label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/[0.12] bg-[#090A14] px-3.5 py-2.5 font-mono text-base text-white"
              >
                {ollamaModels.length === 0 ? (
                  <option value="">
                    {ollamaStatus === 'checking' ? '...' : lang === 'en' ? 'No local models detected' : 'Nessun modello locale rilevato'}
                  </option>
                ) : (
                  ollamaModels.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="flex items-end md:col-span-2">
              <button
                type="button"
                onClick={checkOllama}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-3 py-2.5 font-mono text-xs font-bold text-cyan-200 hover:bg-cyan-400/20"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${ollamaStatus === 'checking' ? 'animate-spin' : ''}`} />
                <span>{t(lang, 'gen.ollamaRefresh')}</span>
              </button>
            </div>
          </div>

          {ollamaStatus === 'offline' && (
            <div className="space-y-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
              <p>{t(lang, 'gen.ollamaHelp')}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#090A14] px-3 py-2">
                <code className="font-mono text-xs text-cyan-300">{ollamaCorsCmd}</code>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard?.writeText(ollamaCorsCmd);
                      setOllamaCopied(true);
                      setTimeout(() => setOllamaCopied(false), 2000);
                    } catch {}
                  }}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 font-mono text-[11px] font-semibold text-cyan-200 hover:bg-cyan-400/20"
                >
                  {ollamaCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{ollamaCopied ? (lang === 'en' ? 'Copied' : 'Copiato') : (lang === 'en' ? 'Copy' : 'Copia')}</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-7">
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder={t(lang, 'gen.topicPlaceholder')}
                className="min-h-[48px] w-full rounded-xl border border-white/[0.12] bg-[#090A14] px-4 py-3 text-base text-white placeholder-zinc-500"
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as any)}
                className="min-h-[48px] w-full rounded-xl border border-white/[0.12] bg-[#090A14] px-4 py-3 text-base text-white"
              >
                <option value="beginner">{t(lang, 'gen.level.beginner')}</option>
                <option value="intermediate">{t(lang, 'gen.level.intermediate')}</option>
                <option value="advanced">{t(lang, 'gen.level.advanced')}</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={isGenerating || ollamaModels.length === 0}
                className="min-h-[48px] w-full cursor-pointer rounded-xl bg-cyan-500 px-4 py-3 font-mono text-xs font-bold tracking-wider text-black uppercase disabled:opacity-40"
              >
                {isGenerating ? t(lang, 'gen.generating') : t(lang, 'gen.generate')}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* LIVE INTERACTIVE PREVIEW */}
      <div>
        <div className="mb-3 flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
          <Layers className="h-3.5 w-3.5 text-cyan-400" />
          <span>{t(lang, 'gen.preview')} — {draft.frontmatter.title[lang]}</span>
        </div>
        <RoadmapRenderer
          slug={`preview-${draft.id}`}
          roadmapTitle={draft.frontmatter.title[lang]}
          tree={draft.tree}
          content={draft.content}
          lang={lang}
        />
      </div>
    </section>
  );
}
