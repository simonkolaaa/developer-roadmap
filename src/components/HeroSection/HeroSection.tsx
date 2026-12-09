import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowUpRight,
  Sparkles,
  Terminal,
  Compass,
  Cpu,
  Command,
  Layers,
  Activity,
} from 'lucide-react';
import AwwwardsShaderCanvas from '../AwwwardsShaderCanvas';
import {
  ART_CHANGE_EVENT,
  ART_PRESETS,
  type ArtDirectionConfig,
  getActiveArtDirection,
} from '../../config/art-direction';
import { localizePath, type Lang } from '../../i18n/ui';

interface HeroSectionProps {
  favoriteRoadmaps?: string[];
  lang?: Lang;
  totalBlueprints?: number;
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789//<>[]{}*#';

function ScrambleText({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(text);
  const timerRef = useRef<number | null>(null);

  const triggerScramble = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    let iteration = 0;
    timerRef.current = window.setInterval(() => {
      setDisplay(
        text
          .split('')
          .map((char, index) => {
            if (char === ' ') return ' ';
            if (index < iteration) return text[index];
            return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          })
          .join('')
      );
      iteration += 0.45;
      if (iteration >= text.length && timerRef.current) {
        window.clearInterval(timerRef.current);
        setDisplay(text);
      }
    }, 24);
  };

  useEffect(() => {
    const t = window.setTimeout(triggerScramble, 350);
    return () => {
      window.clearTimeout(t);
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [text]);

  return (
    <span
      onMouseEnter={triggerScramble}
      className={`inline-block cursor-pointer ${className}`}
    >
      {display}
    </span>
  );
}

const LIVE_BLUEPRINT_NODES = [
  {
    id: '01',
    code: 'SYS.AI',
    title: 'AI & LLM Engineering',
    slug: '/ai-engineer',
    status: 'ATTIVO // 98%',
    x: 16,
    y: 22,
  },
  {
    id: '02',
    code: 'SEC.OPS',
    title: 'Cybersecurity & Zero-Trust',
    slug: '/cybersecurity',
    status: 'CORE // 100%',
    x: 68,
    y: 18,
  },
  {
    id: '03',
    code: 'ARC.FS',
    title: 'Full-Stack & Cloud Native',
    slug: '/full-stack',
    status: 'SYNC // 94%',
    x: 24,
    y: 68,
  },
  {
    id: '04',
    code: 'GEN.UI',
    title: 'Frontend Avanzato & WebGL',
    slug: '/frontend-avanzato',
    status: 'SOTD // 100%',
    x: 74,
    y: 72,
  },
];

export function HeroSection(props: HeroSectionProps) {
  const { lang = 'it', totalBlueprints = 80 } = props;
  const containerRef = useRef<HTMLElement | null>(null);
  const [artConfig, setArtConfig] = useState<ArtDirectionConfig>(
    ART_PRESETS.CYBER_NEXUS
  );
  const [telemetry, setTelemetry] = useState({
    x: '0.500',
    y: '0.500',
    vel: '0.00',
    activeNode: 0,
  });

  // Normalized mouse [-0.5, 0.5] for 3D tilt & kinetic skew
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const skewVelocity = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 110, damping: 24, mass: 0.6 });
  const smoothY = useSpring(mouseY, { stiffness: 110, damping: 24, mass: 0.6 });
  const smoothSkew = useSpring(skewVelocity, {
    stiffness: 180,
    damping: 22,
    mass: 0.4,
  });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [9, -9]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-11, 11]);
  const titleX = useTransform(smoothX, [-0.5, 0.5], [-16, 16]);
  const titleY = useTransform(smoothY, [-0.5, 0.5], [-10, 10]);

  useEffect(() => {
    setArtConfig(getActiveArtDirection());
    const onArt = (e: Event) => {
      const custom = e as CustomEvent<ArtDirectionConfig>;
      if (custom.detail) setArtConfig(custom.detail);
    };
    window.addEventListener(ART_CHANGE_EVENT, onArt);
    return () => window.removeEventListener(ART_CHANGE_EVENT, onArt);
  }, []);

  useEffect(() => {
    let lastX = 0;
    let lastTime = performance.now();

    const onMove = (e: MouseEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = e.clientX / w - 0.5;
      const ny = e.clientY / h - 0.5;
      mouseX.set(nx);
      mouseY.set(ny);

      const now = performance.now();
      const dt = Math.max(now - lastTime, 16);
      const vx = ((e.clientX - lastX) / dt) * 10;
      lastX = e.clientX;
      lastTime = now;

      const clampedSkew = Math.max(-7, Math.min(7, vx * -0.45));
      skewVelocity.set(clampedSkew);

      setTelemetry((prev) => ({
        ...prev,
        x: (nx + 0.5).toFixed(3),
        y: (ny + 0.5).toFixed(3),
        vel: Math.min(9.99, Math.abs(vx)).toFixed(2),
      }));
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const openCommandPalette = () => {
    window.dispatchEvent(new CustomEvent('command.k'));
  };

  return (
    <section
      ref={containerRef}
      className="relative min-h-[100svh] w-full overflow-hidden bg-[#030307] pt-24 pb-16 text-white select-none md:pt-28 md:pb-24"
    >
      {/* 1. Custom WebGL GLSL Generative Shader Canvas */}
      <div className="pointer-events-none absolute inset-0 z-0 opacity-90">
        <AwwwardsShaderCanvas />
      </div>

      {/* 2. Architectural Swiss / Sci-Fi Coordinate Framing Lines */}
      <div className="pointer-events-none absolute inset-0 z-[1]">
        <div className="mx-auto flex h-full max-w-[1440px] justify-between px-4 sm:px-8">
          <div className="h-full w-px bg-white/[0.05]" />
          <div className="hidden h-full w-px bg-white/[0.04] lg:block" />
          <div className="hidden h-full w-px bg-white/[0.04] md:block" />
          <div className="h-full w-px bg-white/[0.05]" />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#030307] via-[#030307]/85 to-transparent" />
      </div>

      {/* 3. Main Asymmetric Editorial + FUI Layout */}
      <div className="relative z-10 mx-auto flex max-w-[1440px] flex-col justify-between px-4 sm:px-8">
        {/* Top FUI Telemetry Strip */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-y border-white/10 py-3 font-mono text-[10px] tracking-[0.22em] text-zinc-400 uppercase">
          <div className="flex items-center gap-3">
            <span
              className="inline-block h-2 w-2 rounded-full animate-pulse"
              style={{
                backgroundColor: artConfig.colors.accent,
                boxShadow: `0 0 12px ${artConfig.colors.accent}`,
              }}
            />
            <span className="font-bold text-white">
              SIMON KOLA // KNOWLEDGE ENGINE v4.0
            </span>
            <span className="hidden text-zinc-500 sm:inline">
              [96 ROADMAPS ATTIVE · ZERO DEAD LINKS]
            </span>
          </div>

          <div className="flex items-center gap-5">
            <span className="hidden md:inline">
              LOC: <strong className="text-zinc-200">45.4642° N, 9.1900° E</strong>
            </span>
            <span>
              CURSOR:{' '}
              <strong className="text-cyan-300">
                X:{telemetry.x} Y:{telemetry.y}
              </strong>
            </span>
            <span className="hidden sm:inline">
              VEL: <strong className="text-purple-300">{telemetry.vel} rad/s</strong>
            </span>
          </div>
        </div>

        {/* Asymmetric 12-Column Grid */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* LEFT 7 COLUMNS: Out-of-scale Kinetic Typography & Editorial Manifesto */}
          <div className="lg:col-span-7">
            {/* Editorial Issue Pill */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-6 inline-flex flex-wrap items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 backdrop-blur-xl"
            >
              <Sparkles
                className="h-3.5 w-3.5"
                style={{ color: artConfig.colors.accent }}
              />
              <span className="font-mono text-[10px] font-bold tracking-[0.22em] text-zinc-200 uppercase">
                AWWWARDS EDITION // INTERACTIVE BLUEPRINT ATLAS
              </span>
            </motion.div>

            {/* Kinetic Out-of-Scale Headline reacting to cursor velocity */}
            <motion.div
              style={{
                x: titleX,
                y: titleY,
                skewX: smoothSkew,
              }}
              className="relative mb-6"
            >
              <div className="font-mono text-[11px] tracking-[0.3em] text-zinc-400 uppercase mb-1">
                {lang === 'en'
                  ? '[001] KNOWLEDGE ARCHITECTURE & AI'
                  : '[001] ARCHITETTURA DELLA CONOSCENZA & AI'}
              </div>

              <h1 className="font-display text-[clamp(3.1rem,8.4vw,7.4rem)] leading-[0.88] font-black tracking-[-0.045em] text-white uppercase">
                <span className="block">
                  <ScrambleText text="SIMON KOLA" />
                </span>
                <span
                  className="block bg-clip-text text-transparent"
                  style={{
                    backgroundImage: `linear-gradient(95deg, #ffffff 0%, ${artConfig.colors.primary} 48%, ${artConfig.colors.secondary} 82%, ${artConfig.colors.accent} 100%)`,
                  }}
                >
                  NEXUS // LAB
                </span>
              </h1>
            </motion.div>

            {/* Editorial Copy + Quick Command Trigger */}
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15 }}
              className="mb-8 max-w-2xl text-base leading-relaxed font-light text-zinc-300 sm:text-lg"
            >
              {lang === 'en' ? (
                <>
                  An independent{' '}
                  <span className="font-medium text-white">
                    interactive engineering atlas
                  </span>
                  : <strong className="text-cyan-300">12 personal paths from IT_notes</strong>,{' '}
                  <strong className="text-purple-300">{totalBlueprints} interactive blueprints</strong>{' '}
                  with concise explanations and a{' '}
                  <strong style={{ color: artConfig.colors.accent }}>
                    Manual, Gemini &amp; Ollama builder
                  </strong>.
                </>
              ) : (
                <>
                  Non una semplice lista di link, ma un{' '}
                  <span className="font-medium text-white">
                    ecosistema ingegneristico interattivo
                  </span>
                  : <strong className="text-cyan-300">12 percorsi personali da IT_notes</strong>,{' '}
                  <strong className="text-purple-300">{totalBlueprints} blueprint interattivi</strong>{' '}
                  esplorabili nodo per nodo e uno studio{' '}
                  <strong style={{ color: artConfig.colors.accent }}>
                    Manuale, Gemini &amp; Ollama
                  </strong>{' '}
                  in tempo reale.
                </>
              )}
            </motion.p>

            {/* Magnetic Action Bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25 }}
              className="flex flex-wrap items-center gap-3.5"
            >
              <a
                href="#roadmaps"
                data-cursor="explore"
                className="group relative inline-flex cursor-pointer items-center gap-3 overflow-hidden rounded-full bg-white px-7 py-4 text-xs font-bold tracking-[0.2em] text-black uppercase transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_40px_rgba(139,92,246,0.55)]"
              >
                <Compass className="h-4 w-4 transition-transform duration-500 group-hover:rotate-45" />
                <span>{lang === 'en' ? 'EXPLORE MAPS' : 'ESPLORA LE MAPPE'}</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>

              <a
                href={localizePath('/ai', lang)}
                data-cursor="view"
                className="group inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-purple-400/40 bg-purple-500/15 px-6 py-4 text-xs font-bold tracking-[0.18em] text-white uppercase backdrop-blur-xl transition-all duration-300 hover:border-purple-400 hover:bg-purple-500/25 hover:shadow-[0_0_30px_rgba(139,92,246,0.35)]"
              >
                <Cpu
                  className="h-4 w-4"
                  style={{ color: artConfig.colors.accent }}
                />
                <span>{lang === 'en' ? 'ROADMAP STUDIO' : 'CREA ROADMAP'}</span>
              </a>

              <a
                href={localizePath('/roadmaps', lang)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-4 text-xs font-semibold tracking-[0.16em] text-zinc-200 uppercase backdrop-blur-xl transition-all hover:border-white/35 hover:bg-white/10 hover:text-white"
              >
                <Layers className="h-4 w-4 text-cyan-400" />
                <span>
                  {lang === 'en'
                    ? `FULL ARCHIVE (${totalBlueprints})`
                    : `CATALOGO COMPLETO (${totalBlueprints})`}
                </span>
              </a>

              <button
                type="button"
                onClick={openCommandPalette}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-black/50 px-4 py-4 font-mono text-[11px] text-zinc-400 backdrop-blur-xl transition-colors hover:border-cyan-400/50 hover:text-white"
                title="Ctrl+K / Cmd+K"
              >
                <Command className="h-3.5 w-3.5 text-cyan-400" />
                <span>{lang === 'en' ? 'SEARCH' : 'CERCA'}</span>
                <kbd className="rounded border border-white/15 bg-white/10 px-1.5 py-0.5 text-[9px] text-zinc-200">
                  ⌘K
                </kbd>
              </button>
            </motion.div>
          </div>

          {/* RIGHT 5 COLUMNS: Interactive 3D Holographic Architecture Console */}
          <div className="lg:col-span-5">
            <motion.div
              style={{
                rotateX,
                rotateY,
                transformPerspective: 1100,
              }}
              className="relative rounded-3xl border border-white/15 bg-[#070710]/85 p-5 shadow-[0_30px_100px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:p-6"
            >
              {/* Top Console Bar */}
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3 font-mono text-[10px] tracking-[0.2em] text-zinc-400 uppercase">
                <div className="flex items-center gap-2">
                  <Terminal className="h-3.5 w-3.5 text-cyan-400" />
                  <span className="font-bold text-white">
                    LIVE TOPOLOGY // MATRIX
                  </span>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[9px] font-bold"
                  style={{
                    backgroundColor: `${artConfig.colors.primary}25`,
                    color: artConfig.colors.accent,
                    border: `1px solid ${artConfig.colors.primary}55`,
                  }}
                >
                  INTERACTIVE NODE GRAPH
                </span>
              </div>

              {/* Interactive SVG Nodal Topology Preview */}
              <div className="relative mb-5 h-[230px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#04040A]">
                {/* Radial Grid Background */}
                <div
                  className="absolute inset-0 opacity-25"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)',
                    backgroundSize: '20px 20px',
                  }}
                />

                {/* Animated SVG Synapses */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <defs>
                    <linearGradient
                      id="heroSynapseGrad"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor={artConfig.colors.primary} />
                      <stop
                        offset="50%"
                        stopColor={artConfig.colors.secondary}
                      />
                      <stop offset="100%" stopColor={artConfig.colors.accent} />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 16 22 C 42 22, 42 18, 68 18"
                    fill="none"
                    stroke="url(#heroSynapseGrad)"
                    strokeWidth="0.7"
                    strokeDasharray="2 2"
                  />
                  <path
                    d="M 16 22 C 20 45, 20 45, 24 68"
                    fill="none"
                    stroke="url(#heroSynapseGrad)"
                    strokeWidth="0.7"
                  />
                  <path
                    d="M 68 18 C 46 42, 46 42, 24 68"
                    fill="none"
                    stroke="url(#heroSynapseGrad)"
                    strokeWidth="0.6"
                    strokeOpacity="0.65"
                  />
                  <path
                    d="M 24 68 C 50 70, 50 70, 74 72"
                    fill="none"
                    stroke="url(#heroSynapseGrad)"
                    strokeWidth="0.8"
                  />
                  <path
                    d="M 68 18 C 71 45, 71 45, 74 72"
                    fill="none"
                    stroke="url(#heroSynapseGrad)"
                    strokeWidth="0.6"
                    strokeDasharray="1.5 1.5"
                  />
                </svg>

                {/* Clickable Nodes in Topology */}
                {LIVE_BLUEPRINT_NODES.map((node, idx) => {
                  const isFocused = telemetry.activeNode === idx;
                  return (
                    <a
                      key={node.id}
                      href={localizePath(node.slug, lang)}
                      onMouseEnter={() =>
                        setTelemetry((prev) => ({ ...prev, activeNode: idx }))
                      }
                      style={{ left: `${node.x}%`, top: `${node.y}%` }}
                      className={`group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-xl border px-3 py-2 backdrop-blur-md transition-all duration-300 ${
                        isFocused
                          ? 'z-20 scale-105 border-cyan-400/80 bg-cyan-500/20 shadow-[0_0_25px_rgba(6,182,212,0.4)]'
                          : 'z-10 border-white/15 bg-black/75 hover:border-white/40'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-mono text-[9px] tracking-wider text-cyan-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                        <span>{node.code}</span>
                      </div>
                      <div className="text-[11px] font-bold text-white whitespace-nowrap">
                        {node.title}
                      </div>
                    </a>
                  );
                })}

                {/* Bottom Status Overlay */}
                <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-between font-mono text-[9px] text-zinc-400">
                  <span>
                    {lang === 'en'
                      ? 'CLICK A NODE TO OPEN THE BLUEPRINT'
                      : 'CLICCA UN NODO PER APRIRE IL BLUEPRINT'}
                  </span>
                  <span className="text-emerald-400">● 60 FPS WEBGL</span>
                </div>
              </div>

              {/* Quick Jump Matrix inside Console */}
              <div className="grid grid-cols-2 gap-2.5">
                {LIVE_BLUEPRINT_NODES.map((node, idx) => (
                  <a
                    key={node.id}
                    href={localizePath(node.slug, lang)}
                    onMouseEnter={() =>
                      setTelemetry((prev) => ({ ...prev, activeNode: idx }))
                    }
                    className="group flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 transition-all hover:border-purple-400/50 hover:bg-white/[0.08]"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[9px] tracking-widest text-zinc-400 uppercase">
                        {node.code} // {node.status}
                      </div>
                      <div className="truncate text-xs font-semibold text-white group-hover:text-cyan-300">
                        {node.title}
                      </div>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                  </a>
                ))}
              </div>

              {/* Console Footer Stats */}
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[10px] text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-emerald-400" />
                  <span>PROGRESS TRACKING: LOCALSTORAGE ATTIVO</span>
                </span>
                <a
                  href={localizePath('/best-practices', lang)}
                  className="cursor-pointer font-bold text-cyan-300 hover:underline"
                >
                  BEST PRACTICES →
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
