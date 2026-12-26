import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  Maximize,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import type { Lang } from '../i18n/ui';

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
  title?: string;
  lang?: Lang;
  definitions?: Record<string, NodeDef>;
  storageScope?: string;
  fullHeight?: boolean;
}

function isFlowchartDiagram(diagram: string): boolean {
  return /^\s*(flowchart|graph)\b/i.test(diagram);
}

// Extract all node IDs and their human-readable labels from Mermaid flowchart syntax
function parseMermaidNodes(diagram: string): Record<string, string> {
  if (!isFlowchartDiagram(diagram)) return {};
  const nodes: Record<string, string> = {};
  const regex =
    /\b([A-Za-z0-9_]+)\s*(?:\[\(\s*"?([^\]"]+)"?\s*\)\]|\[{1,2}\s*"?([^\]"]+)"?\s*\]{1,2}|\(\s*"?([^)"]+)"?\s*\)|\{\s*"?([^}"]+)"?\s*\})/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(diagram)) !== null) {
    const id = match[1];
    if (
      id === 'flowchart' ||
      id === 'graph' ||
      id === 'subgraph' ||
      id === 'click' ||
      id === 'style' ||
      id === 'class'
    ) {
      continue;
    }
    const label = (match[2] || match[3] || match[4] || match[5] || id).trim();
    nodes[id] = label;
  }
  return nodes;
}

function computeFitScale(
  boxW: number,
  boxH: number,
  vbW: number,
  vbH: number,
): number {
  if (!boxW || !boxH || !vbW || !vbH) return 1;
  const availW = Math.max(80, boxW - 32);
  const availH = Math.max(80, boxH - 32);
  const raw = Math.min(availW / vbW, availH / vbH, 1.15);
  return Number(Math.max(0.25, raw).toFixed(3));
}

function readSvgNaturalSize(svg: SVGSVGElement): { w: number; h: number } {
  const vbAttr = svg.getAttribute('viewBox');
  if (vbAttr) {
    const parts = vbAttr
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      return { w: parts[2], h: parts[3] };
    }
  }
  try {
    const bbox = svg.getBBox();
    if (bbox.width > 0 && bbox.height > 0) {
      return { w: bbox.width, h: bbox.height };
    }
  } catch {
    // getBBox can throw if hidden
  }
  const attrW = parseFloat(svg.getAttribute('width') || '0');
  const attrH = parseFloat(svg.getAttribute('height') || '0');
  return {
    w: attrW > 0 ? attrW : 480,
    h: attrH > 0 ? attrH : 320,
  };
}

export const MermaidRenderer = ({
  content,
  title,
  lang = 'it',
  definitions = {},
  storageScope,
  fullHeight = false,
}: MermaidRendererProps) => {
  const isEn = lang === 'en';
  const viewportRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [selectedNode, setSelectedNode] = useState<(NodeDef & { id: string }) | null>(null);
  const [completedNodes, setCompletedNodes] = useState<string[]>([]);
  const [parsedNodes, setParsedNodes] = useState<Record<string, string>>({});
  const [clickableCount, setClickableCount] = useState<number>(0);
  const [svgDims, setSvgDims] = useState<{ w: number; h: number } | null>(null);
  const [fitScale, setFitScale] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const userAdjustedRef = useRef(false);

  const getStorageKey = () => {
    if (typeof window === 'undefined') return 'simonkola-roadmap-progress-default';
    const pathSlug = window.location.pathname.replace(/\//g, '_') || 'home';
    const scope = storageScope ? storageScope.replace(/[^a-zA-Z0-9_-]/g, '_') : pathSlug;
    return `simonkola-roadmap-progress-${scope}`;
  };

  useEffect(() => {
    userAdjustedRef.current = false;
    setPan({ x: 0, y: 0 });
  }, [content, isFullscreen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = JSON.parse(localStorage.getItem(getStorageKey()) || '[]');
      if (Array.isArray(saved)) {
        setCompletedNodes(
          saved.filter((x): x is string => typeof x === 'string' && x.length > 0),
        );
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
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isFullscreen]);

  const applyFitToViewport = useCallback(
    (dims: { w: number; h: number } | null, force = false) => {
      const vp = viewportRef.current;
      if (!vp || !dims) return;
      const rect = vp.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nextFit = computeFitScale(rect.width, rect.height, dims.w, dims.h);
      setFitScale(nextFit);
      if (force || !userAdjustedRef.current) {
        setZoom(nextFit);
        setPan({ x: 0, y: 0 });
      }
    },
    [],
  );

  // Re-fit whenever viewport resizes or fullscreen toggles
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || !svgDims) return;

    applyFitToViewport(svgDims, !userAdjustedRef.current);

    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      applyFitToViewport(svgDims, false);
    });
    ro.observe(vp);
    return () => ro.disconnect();
  }, [svgDims, isFullscreen, applyFitToViewport]);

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
          text: isEn
            ? `Key concept node: "${fallbackTitle}". Mark this node completed once you master its theory and practice.`
            : `Modulo chiave del percorso: "${fallbackTitle}". Segna questo nodo come completato una volta padroneggiati i concetti teorici e pratici correlati.`,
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
              primaryColor: '#13162B',
              primaryTextColor: '#F8FAFC',
              primaryBorderColor: '#8B5CF6',
              lineColor: '#22D3EE',
              secondaryColor: '#0F1120',
              tertiaryColor: '#090A14',
              mainBkg: '#0D1020',
              nodeBorder: '#8B5CF6',
              clusterBkg: '#111428',
              clusterBorder: '#8B5CF6',
              titleColor: '#F8FAFC',
              edgeLabelBackground: '#090A14',
              fontFamily: 'Space Grotesk, DM Sans, sans-serif',
            },
            flowchart: {
              htmlLabels: true,
              curve: 'basis',
              useMaxWidth: false,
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
  }, [isEn]);

  useEffect(() => {
    if (!isLoaded || !containerRef.current || !content) return;

    let cancelled = false;
    const renderMermaid = async () => {
      try {
        const id = `mermaid-${Math.random().toString(36).substring(2, 9)}`;
        let diagram = content;
        const isFlow = isFlowchartDiagram(content);

        if (isFlow) {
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
                `    style ${nodeId} fill:#052218,stroke:#10B981,stroke-width:2.5px,color:#34D399`,
              );
              classLines.push(`    class ${nodeId} completedNode`);
            } else if (definitions[nodeId]) {
              styleLines.push(
                `    style ${nodeId} fill:#1A1328,stroke:#F59E0B,stroke-width:2.5px,color:#FBBF24`,
              );
              classLines.push(`    class ${nodeId} definedNode`);
            } else {
              styleLines.push(
                `    style ${nodeId} fill:#0E1124,stroke:#8B5CF6,stroke-width:2px,color:#F1F5F9`,
              );
            }
          });

          if (clickLines.length > 0) {
            diagram += '\n\n    %% Auto-generated clicks and styles';
            diagram += '\n' + clickLines.join('\n');
            diagram += '\n' + styleLines.join('\n');
            diagram += '\n' + classLines.join('\n');
          }
        }

        const { svg, bindFunctions } = await window.mermaid.render(id, diagram);
        if (cancelled || !containerRef.current) return;

        const container = containerRef.current;
        container.innerHTML = svg;
        if (bindFunctions) {
          bindFunctions(container);
        }

        // Remove Mermaid's forced width="100%" / maxWidth and lock to real viewBox dimensions
        const svgEl = container.querySelector('svg') as SVGSVGElement | null;
        if (svgEl) {
          const natural = readSvgNaturalSize(svgEl);
          svgEl.removeAttribute('width');
          svgEl.removeAttribute('height');
          svgEl.style.width = `${natural.w}px`;
          svgEl.style.height = `${natural.h}px`;
          svgEl.style.maxWidth = 'none';
          svgEl.style.display = 'block';
          setSvgDims(natural);
          requestAnimationFrame(() => applyFitToViewport(natural, !userAdjustedRef.current));
        }

        // Count real clickable nodes rendered in the DOM
        if (isFlow) {
          const domNodes = container.querySelectorAll('g.node.clickable, g.node').length;
          const fallbackCount = Object.keys(parsedNodes).length;
          setClickableCount(domNodes > 0 ? domNodes : fallbackCount);
        } else {
          setClickableCount(0);
        }

        Object.keys(definitions).forEach((nodeId) => {
          if (completedNodes.includes(nodeId)) return;
          const byId = container.querySelector(
            `g[id*="flowchart-${nodeId}-"], g[id="${nodeId}"]`,
          );
          if (byId) {
            byId.classList.add('definedNode');
            byId.querySelectorAll('rect, circle, polygon, path').forEach((shape) => {
              const el = shape as SVGElement;
              el.style.stroke = '#F59E0B';
              el.style.strokeWidth = '2.5px';
              el.style.fill = '#1A1328';
              el.style.filter = 'drop-shadow(0 0 10px rgba(245,158,11,0.45))';
              el.style.cursor = 'pointer';
            });
            byId
              .querySelectorAll('.label, .nodeLabel, foreignObject p, foreignObject span, text')
              .forEach((label) => {
                const el = label as HTMLElement;
                el.style.color = '#FBBF24';
                el.style.fill = '#FBBF24';
                el.style.fontWeight = '700';
              });
          }
        });

        completedNodes.forEach((nodeId) => {
          const byId = container.querySelector(
            `g[id*="flowchart-${nodeId}-"], g[id="${nodeId}"]`,
          );
          if (byId) {
            byId.classList.add('completedNode');
            byId.classList.remove('definedNode');
            byId.querySelectorAll('rect, circle, polygon, path').forEach((shape) => {
              const el = shape as SVGElement;
              el.style.stroke = '#10B981';
              el.style.strokeWidth = '3px';
              el.style.fill = '#052218';
              el.style.filter = 'drop-shadow(0 0 12px rgba(16,185,129,0.55))';
              el.style.cursor = 'pointer';
            });
            byId
              .querySelectorAll('.label, .nodeLabel, foreignObject p, foreignObject span, text')
              .forEach((label) => {
                const el = label as HTMLElement;
                el.style.color = '#34D399';
                el.style.fill = '#34D399';
                el.style.fontWeight = '700';
              });
          }
        });
      } catch (err) {
        console.error('[MermaidRenderer] render error:', err);
      }
    };

    renderMermaid();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, content, definitions, completedNodes, parsedNodes, applyFitToViewport]);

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

  const clampZoom = (next: number) => Math.max(0.25, Math.min(2.4, Number(next.toFixed(3))));

  const handleResetFit = () => {
    userAdjustedRef.current = false;
    if (svgDims) {
      applyFitToViewport(svgDims, true);
    } else {
      setZoom(fitScale);
      setPan({ x: 0, y: 0 });
    }
  };

  const handleZoomStep = (delta: number) => {
    userAdjustedRef.current = true;
    setZoom((z) => clampZoom(z + delta));
  };

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (e) => {
    if (!e.ctrlKey && !e.metaKey && !fullHeight && !isFullscreen) return;
    e.preventDefault();
    userAdjustedRef.current = true;
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom((z) => clampZoom(z + delta));
  };

  const handlePointerDown: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if ((e.target as HTMLElement).closest('g.node, button, a')) return;
    userAdjustedRef.current = true;
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (!dragStartRef.current) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (!dragStartRef.current) return;
    dragStartRef.current = null;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const isFlow = isFlowchartDiagram(content);
  const validNodeIds = new Set([...Object.keys(parsedNodes), ...Object.keys(definitions)]);
  const totalNodesCount = clickableCount > 0 ? clickableCount : validNodeIds.size;
  const completedCount = completedNodes.filter((id) => validNodeIds.has(id)).length;
  const progressPercent =
    totalNodesCount > 0
      ? Math.min(100, Math.round((completedCount / totalNodesCount) * 100))
      : 0;

  return (
    <div
      data-testid="mermaid-panel"
      className={`mermaid-container relative flex w-full flex-col overflow-hidden border border-violet-500/25 bg-[#070712] shadow-[0_0_50px_rgba(0,0,0,0.75)] ${
        isFullscreen
          ? 'fixed inset-3 z-[230] rounded-3xl p-4 sm:inset-5 sm:p-5'
          : fullHeight
            ? 'h-full min-h-[340px] rounded-2xl p-3.5 sm:p-4'
            : 'min-h-[340px] rounded-2xl p-4 sm:p-5'
      }`}
    >
      {/* Top Active Map Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_8px_#22D3EE]" />
          <span className="truncate font-mono text-[10.5px] font-bold tracking-[0.18em] text-cyan-300 uppercase">
            {isEn ? 'ACTIVE MAP' : 'MAPPA ATTIVA'} // {title || (isEn ? 'Concept Map' : 'Mappa Concettuale')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center overflow-hidden rounded-lg border border-white/[0.1] bg-white/[0.03]">
            <button
              type="button"
              onClick={() => handleZoomStep(-0.15)}
              aria-label={isEn ? 'Zoom out' : 'Riduci zoom'}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border-r border-white/[0.08] text-slate-300 transition-colors hover:bg-violet-500/20 hover:text-white"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetFit}
              aria-label={isEn ? 'Fit diagram' : 'Adatta mappa'}
              className="inline-flex h-8 cursor-pointer items-center justify-center border-r border-white/[0.08] px-2 font-mono text-[10px] font-semibold text-slate-300 tabular-nums transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => handleZoomStep(0.15)}
              aria-label={isEn ? 'Zoom in' : 'Ingrandisci'}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-slate-300 transition-colors hover:bg-violet-500/20 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            data-testid="mermaid-fit-btn"
            onClick={handleResetFit}
            title={isEn ? 'Fit diagram to panel' : 'Adatta mappa al pannello'}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-2.5 font-mono text-[10px] font-semibold tracking-wider text-slate-200 uppercase transition-colors hover:border-cyan-400/50 hover:bg-cyan-500/10 hover:text-white"
          >
            <Maximize className="h-3 w-3 text-cyan-300" />
            <span>{isEn ? 'Fit' : 'Adatta'}</span>
          </button>

          <button
            type="button"
            data-testid="mermaid-fullscreen-btn"
            onClick={() => setIsFullscreen((v) => !v)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-violet-400/35 bg-violet-500/15 px-2.5 font-mono text-[10px] font-semibold tracking-wider text-violet-200 uppercase transition-colors hover:border-cyan-400/60 hover:bg-violet-500/25 hover:text-white"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5 text-cyan-300" />
                <span className="hidden sm:inline">{isEn ? 'Exit' : 'Esci'}</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5 text-cyan-300" />
                <span className="hidden sm:inline">{isEn ? 'Fullscreen' : 'Schermo intero'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Compact Legend & Progress Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] tracking-[0.14em] text-amber-300 uppercase">
            <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#F59E0B]" />
            {isEn ? 'In-Depth Notes' : 'Appunti Approfonditi'}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] tracking-[0.14em] text-violet-300 uppercase">
            <span className="h-2 w-2 rounded-full bg-violet-400" />
            {isEn ? 'Interactive Node' : 'Nodo Interattivo'}
          </span>
          {isFlow && totalNodesCount > 0 && (
            <span
              data-testid="mermaid-completed-counter"
              className="inline-flex items-center gap-1.5 font-mono text-[9.5px] tracking-[0.14em] text-emerald-300 uppercase"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
              {isEn ? 'Completed' : 'Completato'} ({completedCount}/{totalNodesCount})
            </span>
          )}
        </div>

        {isFlow && totalNodesCount > 0 && (
          <div className="flex items-center gap-2.5">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="font-mono text-[10.5px] font-bold text-cyan-400 tabular-nums">
              {progressPercent}%
            </span>
          </div>
        )}
      </div>

      {/* Interactive Auto-Fit Zoom/Pan SVG Viewport */}
      <div
        ref={viewportRef}
        data-testid="mermaid-viewport"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-white/[0.06] bg-[radial-gradient(circle_at_50%_0%,rgba(139,92,246,0.08),transparent_60%),#05060D] p-3 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        } ${fullHeight || isFullscreen ? 'min-h-[280px]' : 'min-h-[260px]'}`}
      >
        <div
          style={{
            width: svgDims ? `${svgDims.w}px` : undefined,
            height: svgDims ? `${svgDims.h}px` : undefined,
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 140ms ease-out',
            flexShrink: 0,
          }}
          className="flex items-center justify-center"
        >
          <div
            ref={containerRef}
            className="mermaid flex items-center justify-center"
          />
        </div>
      </div>

      {/* Interactive Node Definition & Progress Modal */}
      {selectedNode && (
        <div
          className="fixed inset-0 z-[240] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedNode(null);
          }}
        >
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-violet-500/40 bg-[#0B0B1E] p-6 shadow-[0_0_60px_rgba(139,92,246,0.25)]">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-cyan-400 to-amber-400" />

            <button
              onClick={() => setSelectedNode(null)}
              className="absolute top-4 right-4 cursor-pointer rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 transition-colors hover:border-white/25 hover:text-white"
              aria-label={isEn ? 'Close' : 'Chiudi'}
            >
              <X size={16} />
            </button>

            <div className="mb-2 flex items-center gap-2">
              <span className="rounded border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-[9px] tracking-[0.25em] text-violet-300 uppercase">
                NODE // {selectedNode.id}
              </span>
              {completedNodes.includes(selectedNode.id) && (
                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] tracking-[0.2em] text-emerald-300 uppercase">
                  {isEn ? 'COMPLETED' : 'COMPLETATO'}
                </span>
              )}
            </div>

            <h3 className="mb-3 pr-8 text-xl font-bold tracking-tight text-white">
              {selectedNode.title}
            </h3>

            <p className="text-sm leading-relaxed text-slate-300">
              {selectedNode.text}
            </p>

            {selectedNode.note && (
              <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3">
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
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 transition-all hover:border-cyan-400 hover:bg-cyan-500/20"
                  >
                    <ExternalLink size={13} />
                    {isEn ? 'Open Resource' : 'Approfondisci Risorsa'}
                  </a>
                ) : (
                  <a
                    href={`https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(selectedNode.title)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition-all hover:border-violet-400/40 hover:text-white"
                  >
                    <Sparkles size={13} className="text-violet-400" />
                    {isEn ? 'Search Docs' : 'Cerca Documentazione'}
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleNodeCompletion(selectedNode.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all ${
                    completedNodes.includes(selectedNode.id)
                      ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                      : 'border-white/15 bg-white/5 text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300'
                  }`}
                >
                  {completedNodes.includes(selectedNode.id) ? (
                    <>
                      <CheckCircle2 size={14} />
                      {isEn ? 'Completed' : 'Completato'}
                    </>
                  ) : (
                    <>
                      <Circle size={14} />
                      {isEn ? 'Mark Done' : 'Segna Completato'}
                    </>
                  )}
                </button>
                <button
                  onClick={() => setSelectedNode(null)}
                  className="cursor-pointer rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-violet-500"
                >
                  {isEn ? 'Close' : 'Chiudi'}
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
          max-width: none !important;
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
          filter: drop-shadow(0 0 12px rgba(139, 92, 246, 0.72));
        }
        .mermaid .edgePath path,
        .mermaid .flowchart-link {
          stroke: rgba(34, 211, 238, 0.7) !important;
          stroke-width: 2px !important;
        }
        .mermaid marker path {
          fill: #22D3EE !important;
          stroke: #22D3EE !important;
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
