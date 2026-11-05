import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MermaidRenderer } from './MermaidRenderer';
import { useToast } from '../hooks/use-toast';
import { Sparkles, BookmarkPlus, Copy, Check, Cpu } from 'lucide-react';

const QUICK_PROMPTS = [
  'AI Agents & RAG Architecture con LangGraph',
  'Microservizi ad alte prestazioni in Rust & gRPC',
  'Creative Coding: WebGL, GLSL Shaders & Three.js',
  'Zero-Trust Cybersecurity & Cloud Pentesting',
  'Kubernetes, Terraform & GitOps Platform Engineering',
];

export const AIGenerator = () => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mermaidData, setMermaidData] = useState('');
  const [definitions, setDefinitions] = useState<Record<string, any>>({});
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  const runGeneration = async (targetPrompt: string) => {
    const clean = targetPrompt.trim();
    if (!clean) return;

    setPrompt(clean);
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/generate-roadmap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: clean }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Errore nella generazione della mappa');
      }

      setMermaidData(data.diagram);
      setDefinitions(data.definitions || {});
      toast.success(`Blueprint generato: "${clean}"`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const generateRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    await runGeneration(prompt);
  };

  const handleSaveToLocal = () => {
    const defaultTitle = prompt.trim() || 'Nuova Roadmap AI';
    const id = 'custom-' + Date.now();
    try {
      const saved = JSON.parse(localStorage.getItem('my-roadmaps') || '[]');
      saved.push({
        id,
        title: defaultTitle,
        content: mermaidData,
        date: new Date().toISOString(),
      });
      localStorage.setItem('my-roadmaps', JSON.stringify(saved));
      toast.success(`Salvata nei tuoi percorsi personali: "${defaultTitle}"`);
    } catch {
      toast.error('Impossibile salvare nel browser');
    }
  };

  const handleCopyMermaid = () => {
    navigator.clipboard?.writeText(mermaidData);
    setCopied(true);
    toast.success('Codice Mermaid copiato negli appunti!');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="relative z-10 flex w-full flex-col items-center gap-8">
      {/* Input Console */}
      <motion.form
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={generateRoadmap}
        className="relative w-full max-w-3xl"
      >
        <div className="relative flex flex-col gap-3 rounded-3xl border border-white/15 bg-[#080812]/90 p-3 shadow-[0_25px_80px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-3 px-3">
            <Cpu className="h-5 w-5 shrink-0 text-cyan-400" />
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Cosa vuoi padroneggiare? (es. Rust Backend, AI Agents, WebGL Shaders...)"
              className="w-full bg-transparent py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none sm:text-base"
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 px-7 py-3.5 font-mono text-xs font-bold tracking-[0.18em] text-white uppercase shadow-[0_0_30px_rgba(139,92,246,0.4)] transition-all hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>SINTESI IN CORSO...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>GENERA BLUEPRINT</span>
              </>
            )}
          </button>
        </div>

        {/* Preset Quick-Trigger Chips */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
            PROVA RAPIDA:
          </span>
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => runGeneration(qp)}
              disabled={loading}
              className="cursor-pointer rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[10px] text-zinc-300 transition-all hover:border-cyan-400/50 hover:bg-cyan-400/10 hover:text-white"
            >
              {qp}
            </button>
          ))}
        </div>
      </motion.form>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-2xl rounded-2xl border border-rose-500/30 bg-rose-950/30 p-4 text-center font-mono text-xs text-rose-300 backdrop-blur-md"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {mermaidData && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mt-2 flex w-full max-w-[1440px] flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#080812]/90 px-5 py-3.5 backdrop-blur-xl">
            <div className="font-mono text-xs text-zinc-300">
              <span className="text-emerald-400">● INTERATTIVO:</span> Clicca su
              qualsiasi nodo del grafo per aprire risorse, guida e segnare il
              completamento.
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSaveToLocal}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 font-mono text-xs font-bold text-emerald-300 transition-colors hover:bg-emerald-500/25"
              >
                <BookmarkPlus className="h-4 w-4" />
                <span>SALVA NEI MIEI PERCORSI</span>
              </button>

              <button
                type="button"
                onClick={handleCopyMermaid}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 font-mono text-xs font-bold text-zinc-200 transition-colors hover:bg-white/15"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span>COPIATO</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-cyan-400" />
                    <span>COPIA CODICE MERMAID</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#06060E] p-3 shadow-[0_30px_100px_rgba(0,0,0,0.85)] sm:p-6">
            <MermaidRenderer
              content={mermaidData}
              definitions={definitions}
              storageScope={`ai:${prompt.toLowerCase().slice(0, 32)}`}
            />
          </div>
        </motion.div>
      )}
    </div>
  );
};
