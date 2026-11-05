import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  ExternalLink,
  Grid,
  Layers,
  MapIcon,
  Maximize2,
  RotateCcw,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { cn } from '../lib/classname.ts';
import { LOCAL_ROADMAPS } from '../data/local-roadmaps';
import { Modal } from './Modal';
import { SubRoadmapRenderer } from './SubRoadmapRenderer';
import './FrameRenderer/FrameRenderer.css';

export interface VisualRoadmapRendererProps {
  roadmapId: string;
  className?: string;
  isCustom?: boolean;
}

interface FlowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  width?: number;
  height?: number;
  data?: {
    label?: string;
    style?: Record<string, any>;
    oldId?: string;
  };
}

interface FlowEdge {
  id: string;
  source: string;
  target: string;
  style?: Record<string, any>;
  data?: {
    edgeStyle?: string;
  };
}

interface ParsedTopicDetail {
  id: string;
  title: string;
  html: string;
  resources: { title: string; url: string; type: string }[];
}

export function VisualRoadmapRenderer(props: VisualRoadmapRendererProps) {
  const { roadmapId, className } = props;
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localData, setLocalData] = useState<any>(null);
  const [selectedMap, setSelectedMap] = useState<any>(null);

  // Official Flow Graph state
  const [flowNodes, setFlowNodes] = useState<FlowNode[]>([]);
  const [flowEdges, setFlowEdges] = useState<FlowEdge[]>([]);
  const [viewMode, setViewMode] = useState<'blueprint' | 'matrix'>('blueprint');
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(0.85);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  // Active topic drawer state
  const [activeTopic, setActiveTopic] = useState<ParsedTopicDetail | null>(null);
  const [isTopicLoading, setIsTopicLoading] = useState(false);

  const storageKey = `simonkola-flow-progress-${roadmapId}`;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(saved)) setCompletedIds(saved);
    } catch {
      setCompletedIds([]);
    }
  }, [roadmapId, storageKey]);

  const toggleCompleted = (nodeId: string) => {
    const next = completedIds.includes(nodeId)
      ? completedIds.filter((id) => id !== nodeId)
      : [...completedIds, nodeId];
    setCompletedIds(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const local = LOCAL_ROADMAPS.find(
      (r) =>
        r.slug === roadmapId ||
        (roadmapId === 'golang' && r.slug === 'go') ||
        (roadmapId === 'cyber-security' && r.slug === 'cybersecurity'),
    );
    setLocalData(local || null);

    // Automatically open first local Mermaid topic inline if present
    if (local?.topics && local.topics.length > 0) {
      const firstTopic = local.topics[0];
      if (typeof firstTopic === 'object' && firstTopic.json) {
        setSelectedMap({
          title: firstTopic.title,
          json: firstTopic.json,
          image: firstTopic.image,
          inline: true,
        });
      }
    }

    async function loadGraph() {
      try {
        setIsLoading(true);
        setError(null);

        const res = await fetch(`/${roadmapId}.json`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.nodes) && data.nodes.length > 0) {
            setFlowNodes(data.nodes);
            setFlowEdges(Array.isArray(data?.edges) ? data.edges : []);
          }
        }
      } catch (err: any) {
        if (!local) {
          setError(err?.message || 'Unable to load roadmap blueprint.');
        }
      } finally {
        setIsLoading(false);
      }
    }

    loadGraph();
  }, [roadmapId]);

  // Interactive clickable nodes from flowNodes
  const interactiveNodes = useMemo(() => {
    return flowNodes.filter((n) => {
      const label = n.data?.label?.trim();
      if (!label) return false;
      return (
        n.type === 'topic' ||
        n.type === 'subtopic' ||
        n.type === 'todo' ||
        n.type === 'button'
      );
    });
  }, [flowNodes]);

  const filteredInteractiveNodes = useMemo(() => {
    if (!searchQuery.trim()) return interactiveNodes;
    const q = searchQuery.toLowerCase();
    return interactiveNodes.filter((n) =>
      (n.data?.label || '').toLowerCase().includes(q),
    );
  }, [interactiveNodes, searchQuery]);

  // Compute SVG bounding box for flowNodes
  const bounds = useMemo(() => {
    const visible = flowNodes.filter(
      (n) =>
        n.position &&
        typeof n.position.x === 'number' &&
        typeof n.position.y === 'number',
    );
    if (visible.length === 0) {
      return { minX: 0, minY: 0, width: 1000, height: 1200 };
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of visible) {
      const x = n.position.x;
      const y = n.position.y;
      const w = n.width || 160;
      const h = n.height || 45;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x + w > maxX) maxX = x + w;
      if (y + h > maxY) maxY = y + h;
    }
    const pad = 60;
    return {
      minX: minX - pad,
      minY: minY - pad,
      width: Math.max(800, maxX - minX + pad * 2),
      height: Math.max(600, maxY - minY + pad * 2),
    };
  }, [flowNodes]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, FlowNode>();
    for (const n of flowNodes) map.set(n.id, n);
    return map;
  }, [flowNodes]);

  async function openNodeTopic(node: FlowNode) {
    const label = node.data?.label?.trim() || node.id;
    setIsTopicLoading(true);
    setActiveTopic({
      id: node.id,
      title: label,
      html: '',
      resources: [],
    });

    try {
      const res = await fetch(`/${roadmapId}/topic@${node.id}`, {
        headers: { Accept: 'text/html' },
      });
      if (!res.ok) throw new Error('Topic not found');
      const rawHtml = await res.text();
      const doc = new DOMParser().parseFromString(rawHtml, 'text/html');

      const resources: { title: string; url: string; type: string }[] = [];
      doc.querySelectorAll('ul').forEach((ul) => {
        const linkItems = Array.from(ul.querySelectorAll('li > a'));
        if (linkItems.length > 0) {
          linkItems.forEach((a) => {
            const rawText = a.textContent || '';
            const href = a.getAttribute('href') || '#';
            const typeMatch = rawText.match(/@([a-z.]+)@/);
            const type = typeMatch?.[1] || 'article';
            const cleanTitle = rawText.replace(/@([a-z.]+)@/, '').trim();
            if (cleanTitle && href) {
              resources.push({ title: cleanTitle, url: href, type });
            }
          });
          ul.remove();
        }
      });

      // Remove duplicate "Visit the following resources..." paragraphs
      doc.querySelectorAll('p').forEach((p) => {
        if (
          p.textContent
            ?.toLowerCase()
            .includes('visit the following resources')
        ) {
          p.remove();
        }
      });

      const h1 = doc.querySelector('h1');
      const extractedTitle = h1?.textContent?.trim() || label;
      if (h1) h1.remove();

      setActiveTopic({
        id: node.id,
        title: extractedTitle,
        html:
          doc.body.innerHTML.trim() ||
          `<p>Concetto fondamentale del percorso <strong>${roadmapId}</strong>: <em>${extractedTitle}</em>.</p>`,
        resources,
      });
    } catch {
      setActiveTopic({
        id: node.id,
        title: label,
        html: `<p>Modulo chiave del percorso <strong>${roadmapId.toUpperCase()}</strong>: <em>${label}</em>. Usa i link sottostanti per approfondire la documentazione ufficiale e segnalo come completato quando hai acquisito padronanza.</p>`,
        resources: [
          {
            title: `Documentazione & Guide su ${label}`,
            url: `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(label)}`,
            type: 'official',
          },
        ],
      });
    } finally {
      setIsTopicLoading(false);
    }
  }

  const totalInteractive = Math.max(interactiveNodes.length, 1);
  const doneCount = completedIds.filter((id) =>
    interactiveNodes.some((n) => n.id === id),
  ).length;
  const pct = Math.min(100, Math.round((doneCount / totalInteractive) * 100));

  return (
    <div
      className={cn(
        'relative w-full overflow-hidden rounded-2xl border border-violet-500/20 bg-[#070712] p-4 sm:p-8 shadow-[0_0_80px_rgba(0,0,0,0.85)]',
        className,
      )}
    >
      {/* ─── 1. ITALIAN CURATED STUDY MODULES (if localRoadmap) ──────────── */}
      {localData?.topics && localData.topics.length > 0 && (
        <div className="mb-10">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <span className="font-mono text-[10px] tracking-[0.3em] text-cyan-400 uppercase">
                // SIMON KOLA . CURATED MODULES
              </span>
              <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-white uppercase">
                Moduli Interattivi &amp; Appunti
              </h3>
            </div>
            <span className="font-mono text-xs text-slate-400">
              Seleziona un modulo per esplorare la mappa concettuale interattiva
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {localData.topics.map((topic: any, index: number) => {
              const topicTitle =
                typeof topic === 'string' ? topic : topic.title;
              const topicJson =
                typeof topic === 'object' ? topic.json : undefined;
              const topicImage =
                typeof topic === 'object' ? topic.image : undefined;
              const isSelected =
                selectedMap?.json === topicJson &&
                selectedMap?.title === topicTitle;

              return (
                <button
                  type="button"
                  key={index}
                  onClick={() => {
                    if (topicJson || topicImage) {
                      setSelectedMap({
                        title: topicTitle,
                        image: topicImage,
                        json: topicJson,
                        inline: true,
                      });
                    }
                  }}
                  className={cn(
                    'group relative flex items-center rounded-xl border p-4 text-left transition-all duration-300 cursor-pointer',
                    isSelected
                      ? 'border-cyan-400/60 bg-cyan-500/10 shadow-[0_0_25px_rgba(34,211,238,0.15)]'
                      : 'border-white/10 bg-[#0C0C1D] hover:border-violet-500/50 hover:bg-violet-500/5',
                  )}
                >
                  <span
                    className={cn(
                      'mr-3.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors',
                      isSelected
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-white/5 text-violet-400 group-hover:bg-violet-500 group-hover:text-white',
                    )}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="flex flex-1 items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-200 group-hover:text-white">
                      {topicTitle}
                    </span>
                    {(topicImage || topicJson) && (
                      <MapIcon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-colors',
                          isSelected
                            ? 'text-cyan-400'
                            : 'text-slate-600 group-hover:text-violet-400',
                        )}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Inline Interactive Mermaid Viewer for Selected Local Module */}
          {selectedMap && (
            <div className="mt-6 rounded-2xl border border-cyan-500/25 bg-[#090918] p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                  <h4 className="font-mono text-sm font-bold tracking-wider text-cyan-300 uppercase">
                    MAPPA ATTIVA // {selectedMap.title}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedMap({ ...selectedMap, inline: false })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-[10px] tracking-wider text-slate-300 uppercase hover:border-cyan-400/40 hover:text-white cursor-pointer"
                >
                  <Maximize2 size={12} />
                  Schermo Intero
                </button>
              </div>

              {selectedMap.json ? (
                <SubRoadmapRenderer
                  jsonUrl={selectedMap.json}
                  roadmapId={roadmapId}
                />
              ) : selectedMap.image ? (
                <img
                  src={selectedMap.image}
                  alt={selectedMap.title}
                  className="mx-auto h-auto max-h-[80vh] w-full object-contain"
                />
              ) : null}
            </div>
          )}

          {/* Fullscreen Modal when requested */}
          {selectedMap && !selectedMap.inline && (
            <Modal
              onClose={() => setSelectedMap({ ...selectedMap, inline: true })}
              bodyClassName="bg-[#080816] border border-violet-500/30 max-w-5xl"
              wrapperClassName="max-w-5xl"
            >
              <div className="p-2">
                <div className="mb-4 flex items-center justify-between px-3 pt-2">
                  <h4 className="font-mono text-lg font-bold text-cyan-400 uppercase">
                    {selectedMap.title}
                  </h4>
                </div>
                <div className="overflow-hidden rounded-xl border border-white/10 bg-[#05050D]">
                  {selectedMap.json && (
                    <SubRoadmapRenderer
                      jsonUrl={selectedMap.json}
                      roadmapId={roadmapId}
                    />
                  )}
                </div>
              </div>
            </Modal>
          )}
        </div>
      )}

      {/* ─── 2. OFFICIAL INTERACTIVE FLOW GRAPH & KNOWLEDGE MATRIX ──────── */}
      {isLoading && (
        <div className="flex min-h-[320px] flex-col items-center justify-center py-16">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-500 border-t-cyan-400" />
          <span className="mt-4 font-mono text-xs tracking-[0.3em] text-slate-400 uppercase">
            SYNTHESIZING BLUEPRINT // {roadmapId.toUpperCase()}
          </span>
        </div>
      )}

      {!isLoading && error && !localData?.topics && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="mb-2 font-mono text-sm font-bold tracking-widest text-rose-400 uppercase">
            // BLUEPRINT OFFLINE
          </p>
          <p className="max-w-md text-sm text-slate-400">{error}</p>
        </div>
      )}

      {!isLoading && flowNodes.length > 0 && (
        <div className="mt-4">
          {/* Interactive Blueprint Toolbar */}
          <div className="mb-6 flex flex-col gap-4 rounded-xl border border-white/10 bg-[#0B0B1E] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-lg border border-white/10 bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('blueprint')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-[11px] font-semibold uppercase transition-all cursor-pointer',
                    viewMode === 'blueprint'
                      ? 'bg-violet-600 text-white shadow-[0_0_15px_rgba(139,92,246,0.5)]'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  <Compass size={13} />
                  01 // Blueprint Graph
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('matrix')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-[11px] font-semibold uppercase transition-all cursor-pointer',
                    viewMode === 'matrix'
                      ? 'bg-cyan-600 text-white shadow-[0_0_15px_rgba(34,211,238,0.4)]'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  <Grid size={13} />
                  02 // Matrix ({interactiveNodes.length} Topics)
                </button>
              </div>

              {/* Progress badge */}
              <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5">
                <span className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                  PROGRESS:
                </span>
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] font-bold text-emerald-400 tabular-nums">
                  {doneCount}/{interactiveNodes.length} ({pct}%)
                </span>
              </div>
            </div>

            {/* Search + Zoom Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtra nodo o tecnologia..."
                  className="w-full rounded-lg border border-white/10 bg-black/50 py-1.5 pr-8 pl-9 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              {viewMode === 'blueprint' && (
                <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/40 p-1">
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) => Math.max(0.4, Number((z - 0.15).toFixed(2))))
                    }
                    className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut size={14} />
                  </button>
                  <span className="px-2 font-mono text-[10px] text-slate-300 tabular-nums">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))
                    }
                    className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(0.85)}
                    className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                    title="Reset Zoom"
                  >
                    <RotateCcw size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* VIEW 01: INTERACTIVE BLUEPRINT SVG GRAPH */}
          {viewMode === 'blueprint' && (
            <div className="relative max-h-[82vh] w-full overflow-auto rounded-xl border border-white/10 bg-[#05050C] p-4 scrollbar-thin">
              <div
                className="mx-auto transition-all duration-200 origin-top"
                style={{
                  width: `${Math.round(bounds.width * zoom)}px`,
                  height: `${Math.round(bounds.height * zoom)}px`,
                }}
              >
                <svg
                  viewBox={`${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`}
                  className="h-full w-full select-none"
                >
                  <defs>
                    <linearGradient id="edgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.65" />
                      <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.65" />
                    </linearGradient>
                  </defs>

                  {/* Render Edges */}
                  {flowEdges.map((edge) => {
                    const src = nodeMap.get(edge.source);
                    const tgt = nodeMap.get(edge.target);
                    if (!src || !tgt) return null;

                    const sx = src.position.x + (src.width || 150) / 2;
                    const sy = src.position.y + (src.height || 42) / 2;
                    const tx = tgt.position.x + (tgt.width || 150) / 2;
                    const ty = tgt.position.y + (tgt.height || 42) / 2;
                    const isDashed =
                      edge.data?.edgeStyle === 'dashed' ||
                      Boolean(edge.style?.strokeDasharray && edge.style.strokeDasharray !== '0');

                    const cy1 = sy + (ty - sy) * 0.45;
                    const cy2 = sy + (ty - sy) * 0.55;

                    return (
                      <path
                        key={edge.id}
                        d={`M ${sx} ${sy} C ${sx} ${cy1}, ${tx} ${cy2}, ${tx} ${ty}`}
                        fill="none"
                        stroke="url(#edgeGrad)"
                        strokeWidth={isDashed ? 2 : 2.5}
                        strokeDasharray={isDashed ? '6 6' : undefined}
                      />
                    );
                  })}

                  {/* Render Background Section / Container Nodes first */}
                  {flowNodes
                    .filter(
                      (n) =>
                        n.type === 'section' ||
                        n.type === 'paragraph' ||
                        n.type === 'vertical' ||
                        n.type === 'horizontal',
                    )
                    .map((node) => {
                      const x = node.position.x;
                      const y = node.position.y;
                      const w = node.width || 180;
                      const h = node.height || 60;
                      const label = node.data?.label?.trim() || '';

                      if (node.type === 'vertical' || node.type === 'horizontal') {
                        return null;
                      }

                      return (
                        <g key={node.id} transform={`translate(${x}, ${y})`}>
                          <rect
                            width={w}
                            height={h}
                            rx={10}
                            fill="rgba(15, 23, 42, 0.35)"
                            stroke="rgba(139, 92, 246, 0.16)"
                            strokeWidth={1.2}
                            strokeDasharray="4 4"
                          />
                          {label && (
                            <text
                              x={w / 2}
                              y={24}
                              textAnchor="middle"
                              fill="#94A3B8"
                              fontSize={12}
                              fontFamily="Space Grotesk, sans-serif"
                            >
                              {label.length > 55 ? label.slice(0, 52) + '...' : label}
                            </text>
                          )}
                        </g>
                      );
                    })}

                  {/* Render Foreground Interactive & Title Nodes */}
                  {flowNodes
                    .filter(
                      (n) =>
                        n.type !== 'section' &&
                        n.type !== 'paragraph' &&
                        n.type !== 'vertical' &&
                        n.type !== 'horizontal',
                    )
                    .map((node) => {
                      const x = node.position.x;
                      const y = node.position.y;
                      const w = node.width || 160;
                      const h = node.height || 42;
                      const label = node.data?.label?.trim() || '';
                      if (!label) return null;

                      const isInteractive =
                        node.type === 'topic' ||
                        node.type === 'subtopic' ||
                        node.type === 'todo' ||
                        node.type === 'button';
                      const isDone = completedIds.includes(node.id);
                      const isMatched =
                        searchQuery.trim().length > 0 &&
                        label.toLowerCase().includes(searchQuery.toLowerCase());
                      const isDimmed =
                        searchQuery.trim().length > 0 && !isMatched;

                      let fill = '#111126';
                      let stroke = 'rgba(139, 92, 246, 0.55)';
                      let textColor = '#F8FAFC';

                      if (node.type === 'title') {
                        fill = 'rgba(139, 92, 246, 0.18)';
                        stroke = '#A78BFA';
                        textColor = '#FFFFFF';
                      } else if (node.type === 'subtopic') {
                        fill = '#0B1324';
                        stroke = 'rgba(34, 211, 238, 0.45)';
                        textColor = '#E2E8F0';
                      }

                      if (isDone) {
                        fill = '#052e16';
                        stroke = '#10B981';
                        textColor = '#34D399';
                      } else if (isMatched) {
                        fill = '#2e1065';
                        stroke = '#FBBF24';
                        textColor = '#FDE68A';
                      }

                      return (
                        <g
                          key={node.id}
                          transform={`translate(${x}, ${y})`}
                          onClick={() => {
                            if (isInteractive) openNodeTopic(node);
                          }}
                          style={{
                            cursor: isInteractive ? 'pointer' : 'default',
                            opacity: isDimmed ? 0.25 : 1,
                            transition: 'opacity 0.2s ease',
                          }}
                          className="group"
                        >
                          <rect
                            width={w}
                            height={h}
                            rx={8}
                            fill={fill}
                            stroke={stroke}
                            strokeWidth={isDone || isMatched ? 2.5 : 1.5}
                          />
                          <text
                            x={w / 2}
                            y={h / 2 + 5}
                            textAnchor="middle"
                            fill={textColor}
                            fontSize={node.type === 'title' ? 16 : 13}
                            fontWeight={node.type === 'title' || node.type === 'topic' ? 700 : 500}
                            fontFamily="Space Grotesk, sans-serif"
                          >
                            {label.length > Math.floor(w / 7.2)
                              ? label.slice(0, Math.max(8, Math.floor(w / 7.5))) + '…'
                              : label}
                          </text>
                        </g>
                      );
                    })}
                </svg>
              </div>
            </div>
          )}

          {/* VIEW 02: SEARCHABLE TOPIC MATRIX */}
          {viewMode === 'matrix' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filteredInteractiveNodes.map((node, idx) => {
                const label = node.data?.label?.trim() || node.id;
                const isDone = completedIds.includes(node.id);
                const isMainTopic = node.type === 'topic';

                return (
                  <div
                    key={node.id}
                    onClick={() => openNodeTopic(node)}
                    className={cn(
                      'group relative flex flex-col justify-between rounded-xl border p-4 transition-all duration-300 cursor-pointer',
                      isDone
                        ? 'border-emerald-500/40 bg-emerald-950/20 hover:border-emerald-400'
                        : isMainTopic
                          ? 'border-violet-500/25 bg-[#0D0D20] hover:border-violet-400/60 hover:bg-violet-500/10'
                          : 'border-white/8 bg-[#090915] hover:border-cyan-400/50 hover:bg-cyan-500/5',
                    )}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="font-mono text-[10px] text-slate-500">
                        // {String(idx + 1).padStart(3, '0')}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 font-mono text-[9px] uppercase',
                          isDone
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : isMainTopic
                              ? 'bg-violet-500/15 text-violet-300'
                              : 'bg-cyan-500/10 text-cyan-300',
                        )}
                      >
                        {isDone ? 'DONE' : isMainTopic ? 'CORE TOPIC' : 'SUBTOPIC'}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-100 group-hover:text-white">
                      {label}
                    </h4>

                    <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-2.5 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1 text-violet-400 group-hover:text-cyan-300">
                        <BookOpen size={12} />
                        Apri Guida
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCompleted(node.id);
                        }}
                        className={cn(
                          'rounded p-1 transition-colors cursor-pointer',
                          isDone
                            ? 'text-emerald-400 hover:text-emerald-300'
                            : 'text-slate-600 hover:text-slate-300',
                        )}
                        title="Segna Completato"
                      >
                        {isDone ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─── 3. CYBER-EDITORIAL SLIDE-OVER TOPIC DRAWER ─────────────────── */}
      {activeTopic && (
        <div
          className="fixed inset-0 z-[10000] flex justify-end bg-black/75 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveTopic(null);
          }}
        >
          <div className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-violet-500/30 bg-[#080816] p-6 sm:p-8 text-slate-100 shadow-[0_0_80px_rgba(139,92,246,0.3)]">
            <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <span className="rounded border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em] text-violet-300 uppercase">
                  TOPIC // {roadmapId.toUpperCase()}
                </span>
                <button
                  type="button"
                  onClick={() => toggleCompleted(activeTopic.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-[10px] font-bold uppercase transition-all cursor-pointer',
                    completedIds.includes(activeTopic.id)
                      ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:border-emerald-400/50 hover:text-emerald-300',
                  )}
                >
                  {completedIds.includes(activeTopic.id) ? (
                    <>
                      <CheckCircle2 size={12} />
                      Completato
                    </>
                  ) : (
                    <>
                      <Circle size={12} />
                      Segna Completato
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveTopic(null)}
                className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-400 hover:border-white/25 hover:text-white cursor-pointer"
                aria-label="Chiudi"
              >
                <X size={16} />
              </button>
            </div>

            {isTopicLoading ? (
              <div className="flex flex-1 flex-col items-center justify-center py-20">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-500 border-t-cyan-400" />
                <span className="mt-3 font-mono text-xs tracking-widest text-slate-400 uppercase">
                  DECRYPTING TOPIC DATA...
                </span>
              </div>
            ) : (
              <div className="flex-1">
                <h2 className="mb-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {activeTopic.title}
                </h2>

                <div
                  className="prose prose-invert max-w-none text-sm leading-relaxed text-slate-300 prose-headings:text-white prose-a:text-cyan-400"
                  dangerouslySetInnerHTML={{ __html: activeTopic.html }}
                />

                {activeTopic.resources.length > 0 && (
                  <div className="mt-8 border-t border-white/10 pt-6">
                    <div className="mb-4 flex items-center gap-2 font-mono text-[11px] tracking-[0.25em] text-cyan-400 uppercase">
                      <Layers size={14} />
                      <span>Curated Learning Resources</span>
                    </div>
                    <ul className="space-y-2.5">
                      {activeTopic.resources.map((res, i) => (
                        <li key={i}>
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3.5 transition-all hover:border-cyan-400/50 hover:bg-cyan-500/10 cursor-pointer"
                          >
                            <div className="flex items-center gap-3 pr-3">
                              <span className="rounded border border-violet-500/30 bg-violet-500/15 px-2 py-0.5 font-mono text-[9px] uppercase text-violet-300">
                                {res.type}
                              </span>
                              <span className="text-xs sm:text-sm font-medium text-slate-200 group-hover:text-white">
                                {res.title}
                              </span>
                            </div>
                            <ExternalLink
                              size={14}
                              className="shrink-0 text-slate-500 group-hover:text-cyan-400"
                            />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
