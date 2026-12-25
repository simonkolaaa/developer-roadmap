import { useEffect, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, Circle, ExternalLink, Sparkles, X } from 'lucide-react';

declare global {
  interface Window {
    mermaid: any;
    showNodeDefinition: (nodeId: string) => void;
  }
}

export interface NodeDef {
  id?: string;
  title: string;
  text: string;
  note?: string;
  githubUrl?: string;
}

interface MermaidRendererProps {
  content: string;
  definitions?: Record<string, NodeDef>;
  storageScope?: string;
}

// Extract all node IDs and their human-readable labels from Mermaid flowchart syntax
function parseMermaidNodes(diagram: string): Record<string, string> {
  const nodes: Record<string, string> = {};
  const regex = /\b([A-Za-z0-9_]+)\s*(?:\[\s*"?([^\]"]+)"?\s*\]|\(\s*"?([^)"]+)"?\s*\)|\{\s*"?([^}"]+)"?\s*\})/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(diagram)) !== null) {
    const id = match[1];
    if (id === 'flowchart' || id === 'graph' || id === 'subgraph' || id === 'click' || id === 'style' || id === 'class') {
      continue;
    }
    const label = (match[2] || match[3] || match[4] || id).trim();
    nodes[id] = label;
  }
  return nodes;
}

export const MermaidRenderer = ({
  content,
  definitions = {},
  storageScope,
}: MermaidRendererProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [selectedNode, setSelectedNode] = useState<(NodeDef & { id: string }) | null>(null);
  const [completedNodes, setCompletedNodes] = useState<string[]>([]);
  const [parsedNodes, setParsedNodes] = useState<Record<string, string>>({});

  const getStorageKey = () => {
    if (typeof window === 'undefined') return 'simonkola-roadmap-progress-default';
    const pathSlug = window.location.pathname.replace(/\//g, '_') || 'home';
    const scope = storageScope ? storageScope.replace(/[^a-zA-Z0-9_-]/g, '_') : pathSlug;
    return `simonkola-roadmap-progress-${scope}`;
  };

  // Load initial progress from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = JSON.parse(localStorage.getItem(getStorageKey()) || '[]');
      if (Array.isArray(saved)) {
        setCompletedNodes(saved.filter((x): x is string => typeof x === 'string' && x.length > 0));
      }
    } catch {
      setCompletedNodes([]);
    }
  }, [content, storageScope]);

  const definitionsRef = useRef(definitions);
  const parsedNodesRef = useRef(parsedNodes);

  useEffect(() => {
    definitionsRef.current = definitions;
  }, [definitions]);

  useEffect(() => {
    const extracted = parseMermaidNodes(content);
    setParsedNodes(extracted);
    parsedNodesRef.current = extracted;
  }, [content]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    window.showNodeDefinition = (nodeId: string) => {
      const def = definitionsRef.current[nodeId];
      const fallbackTitle = parsedNodesRef.current[nodeId] || nodeId;
      if (def) {
        setSelectedNode({
          ...def,
          id: nodeId,
          title: def.title || fallbackTitle,
        });
      } else {
        setSelectedNode({
          id: nodeId,
          title: fallbackTitle,
          text: `Modulo chiave del percorso: "${fallbackTitle}". Segna questo nodo come completato una volta padroneggiati i concetti teorici e pratici correlati.`,
        });
      }
    };

    if (!window.mermaid) {
      let cancelled = false;
      import('mermaid')
        .then(({ default: mermaid }) => {
          if (cancelled) return;
          mermaid.initialize({
            startOnLoad: false,
            theme: 'dark',
            securityLevel: 'loose',
            themeVariables: {
              primaryColor: '#8B5CF6',
              primaryTextColor: '#F8FAFC',
              primaryBorderColor: '#8B5CF6',
              lineColor: '#38BDF8',
              secondaryColor: '#0F172A',
              tertiaryColor: '#090914',
              mainBkg: '#0B0B1A',
              nodeBorder: '#8B5CF6',
              clusterBkg: '#111128',
              titleColor: '#F8FAFC',
              fontFamily: 'Space Grotesk, DM Sans, sans-serif',
            },
            flowchart: {
              htmlLabels: true,
              curve: 'basis',
            },
          });
          window.mermaid = mermaid;
          setIsLoaded(true);
        })
        .catch(() => {
          // ignore lazy import failure
        });
      return () => {
        cancelled = true;
      };
    } else {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded || !containerRef.current || !content) return;

    const renderMermaid = async () => {
      try {
        const id = `mermaid-${Math.random().toString(36).substring(2, 9)}`;
        let diagram = content;

        const allNodeIds = Array.from(
          new Set([...Object.keys(parsedNodes), ...Object.keys(definitions)]),
        );

        const clickLines: string[] = [];
        const styleLines: string[] = [];
        const classLines: string[] = [];

        allNodeIds.forEach((nodeId) => {
          if (!diagram.includes(`click ${nodeId}`)) {
            clickLines.push(`    click ${nodeId} showNodeDefinition`);
          }
          if (completedNodes.includes(nodeId)) {
            styleLines.push(
              `    style ${nodeId} fill:#051e16,stroke:#10b981,stroke-width:3px,color:#34d399`,
            );
            classLines.push(`    class ${nodeId} completedNode`);
          } else if (definitions[nodeId]) {
            styleLines.push(
              `    style ${nodeId} fill:#130d26,stroke:#fbbf24,stroke-width:3px,color:#fbbf24`,
            );
            classLines.push(`    class ${nodeId} definedNode`);
          } else {
            styleLines.push(
              `    style ${nodeId} fill:#0B0B1E,stroke:#8B5CF6,stroke-width:2px,color:#E2E8F0`,
            );
          }
        });

        if (clickLines.length > 0) {
          diagram += '\n\n    %% Auto-generated clicks and styles';
          diagram += '\n' + clickLines.join('\n');
          diagram += '\n' + styleLines.join('\n');
          diagram += '\n' + classLines.join('\n');
        }

        const { svg, bindFunctions } = await window.mermaid.render(id, diagram);

        if (containerRef.current) {
          containerRef.current.innerHTML = svg;
          if (bindFunctions) {
            bindFunctions(containerRef.current);
          }

          const container = containerRef.current;

          // Apply golden border styles to defined nodes
          Object.keys(definitions).forEach((nodeId) => {
            if (completedNodes.includes(nodeId)) return;
            const byId = container.querySelector(
              `g[id*="flowchart-${nodeId}-"], g[id="${nodeId}"]`,
            );
            if (byId) {
              byId.classList.add('definedNode');
              byId.querySelectorAll('rect, circle, polygon, path').forEach((shape) => {
                const el = shape as SVGElement;
                el.style.stroke = '#fbbf24';
                el.style.strokeWidth = '2.5px';
                el.style.fill = '#120e24';
                el.style.filter = 'drop-shadow(0 0 10px rgba(251,191,36,0.45))';
                el.style.cursor = 'pointer';
              });
              byId
                .querySelectorAll('.label, .nodeLabel, foreignObject p, foreignObject span, text')
                .forEach((label) => {
                  const el = label as HTMLElement;
                  el.style.color = '#fbbf24';
                  el.style.fill = '#fbbf24';
                  el.style.fontWeight = '700';
                });
            }
          });

          // Apply emerald glow to completed nodes
          completedNodes.forEach((nodeId) => {
            const byId = container.querySelector(
              `g[id*="flowchart-${nodeId}-"], g[id="${nodeId}"]`,
            );
            if (byId) {
              byId.classList.add('completedNode');
              byId.classList.remove('definedNode');
              byId.querySelectorAll('rect, circle, polygon, path').forEach((shape) => {
                const el = shape as SVGElement;
                el.style.stroke = '#10b981';
                el.style.strokeWidth = '3px';
                el.style.fill = '#051e16';
                el.style.filter = 'drop-shadow(0 0 12px rgba(16,185,129,0.6))';
                el.style.cursor = 'pointer';
              });
              byId
                .querySelectorAll('.label, .nodeLabel, foreignObject p, foreignObject span, text')
                .forEach((label) => {
                  const el = label as HTMLElement;
                  el.style.color = '#34d399';
                  el.style.fill = '#34d399';
                  el.style.fontWeight = '700';
                });
            }
          });
        }
      } catch (err) {
        console.error('[MermaidRenderer] render error:', err);
      }
    };

    renderMermaid();
  }, [isLoaded, content, definitions, completedNodes, parsedNodes]);

  const toggleNodeCompletion = (nodeId: string) => {
    const key = getStorageKey();
    const exists = completedNodes.includes(nodeId);
    const updated = exists
      ? completedNodes.filter((id) => id !== nodeId)
      : [...completedNodes, nodeId];
    setCompletedNodes(updated);
    try {
      localStorage.setItem(key, JSON.stringify(updated));
    } catch {}
  };

  const totalNodesCount = Math.max(
    Object.keys(parsedNodes).length,
    Object.keys(definitions).length,
    1,
  );
  const completedCount = completedNodes.length;
  const progressPercent = Math.min(100, Math.round((completedCount / totalNodesCount) * 100));

  return (
    <div className="mermaid-container relative flex min-h-[360px] w-full flex-col items-center overflow-hidden rounded-2xl border border-violet-500/20 bg-[#070712] p-4 sm:p-6 shadow-[0_0_50px_rgba(0,0,0,0.8)]">
      {/* Top HUD Progress & Legend Bar */}
      <div className="mb-6 flex w-full flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-amber-400 uppercase">
            <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
            Appunti Approfonditi
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-violet-400 uppercase">
            <span className="h-2 w-2 rounded-full bg-violet-400" />
            Nodo Interattivo (Clicca per dettagli)
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-emerald-400 uppercase">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
            Completato ({completedCount}/{totalNodesCount})
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="font-mono text-[11px] font-bold text-cyan-400 tabular-nums">
            {progressPercent}%
          </span>
        </div>
      </div>

      {/* Mermaid SVG Canvas */}
      <div ref={containerRef} className="mermaid flex w-full justify-center overflow-x-auto py-2" />

      {/* Interactive Node Definition & Progress Modal */}
      {selectedNode && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedNode(null);
          }}
        >
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-violet-500/40 bg-[#0B0B1E] p-6 shadow-[0_0_60px_rgba(139,92,246,0.25)]">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-cyan-400 to-amber-400" />

            <button
              onClick={() => setSelectedNode(null)}
              className="absolute top-4 right-4 rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 transition-colors hover:border-white/25 hover:text-white cursor-pointer"
              aria-label="Chiudi"
            >
              <X size={16} />
            </button>

            <div className="mb-2 flex items-center gap-2">
              <span className="rounded border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-[9px] tracking-[0.25em] text-violet-300 uppercase">
                NODE // {selectedNode.id}
              </span>
              {completedNodes.includes(selectedNode.id) && (
                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] tracking-[0.2em] text-emerald-300 uppercase">
                  COMPLETATO
                </span>
              )}
            </div>

            <h3 className="mb-3 pr-8 text-xl font-bold tracking-tight text-white uppercase">
              {selectedNode.title}
            </h3>

            <p className="text-sm leading-relaxed text-slate-300">
              {selectedNode.text}
            </p>

            {selectedNode.note && (
              <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                <div className="flex items-center gap-2 font-mono text-[10px] tracking-wider text-amber-300 uppercase">
                  <BookOpen size={13} />
                  <span>Modulo Appunti: {selectedNode.note}</span>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div className="flex flex-wrap gap-2">
                {selectedNode.githubUrl ? (
                  <a
                    href={selectedNode.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 transition-all hover:border-cyan-400 hover:bg-cyan-500/20 cursor-pointer"
                  >
                    <ExternalLink size={13} />
                    Approfondisci Risorsa
                  </a>
                ) : (
                  <a
                    href={`https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(selectedNode.title)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition-all hover:border-violet-400/40 hover:text-white cursor-pointer"
                  >
                    <Sparkles size={13} className="text-violet-400" />
                    Cerca Documentazione
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleNodeCompletion(selectedNode.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    completedNodes.includes(selectedNode.id)
                      ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                      : 'border-white/15 bg-white/5 text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300'
                  }`}
                >
                  {completedNodes.includes(selectedNode.id) ? (
                    <>
                      <CheckCircle2 size={14} />
                      Completato
                    </>
                  ) : (
                    <>
                      <Circle size={14} />
                      Segna Completato
                    </>
                  )}
                </button>
                <button
                  onClick={() => setSelectedNode(null)}
                  className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-violet-500 cursor-pointer"
                >
                  Chiudi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .mermaid svg {
          height: auto !important;
          max-width: 100% !important;
        }
        .mermaid .node rect,
        .mermaid .node circle,
        .mermaid .node polygon {
          stroke-width: 2px;
          transition: all 0.25s ease;
          cursor: pointer;
        }
        .mermaid .node:hover rect,
        .mermaid .node:hover circle,
        .mermaid .node:hover polygon {
          filter: drop-shadow(0 0 12px rgba(139, 92, 246, 0.7));
        }
        .mermaid .edgePath path {
          stroke: rgba(56, 189, 248, 0.55) !important;
          stroke-width: 2px !important;
        }
        .mermaid .label {
          color: #f8fafc;
          font-family: 'Space Grotesk', sans-serif;
        }
      `,
        }}
      />
    </div>
  );
};
