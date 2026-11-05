import React, { useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  Terminal,
  Cpu,
  Shield,
  Database,
  Layout,
  Sparkles,
  Server,
  Code2,
  Network,
  ArrowUpRight,
  Search,
  Layers,
} from 'lucide-react';
import { LOCAL_ROADMAPS, type LocalRoadmap } from '../../data/local-roadmaps';

const getIconForRoadmap = (slug: string) => {
  switch (slug) {
    case 'frontend':
    case 'frontend-avanzato':
      return <Layout className="h-5 w-5 text-cyan-400" />;
    case 'backend':
    case 'backend-nodejs':
      return <Server className="h-5 w-5 text-emerald-400" />;
    case 'devops':
      return <Network className="h-5 w-5 text-amber-400" />;
    case 'ai-engineer':
    case 'machine-learning':
      return <Sparkles className="h-5 w-5 text-purple-400" />;
    case 'cybersecurity':
      return <Shield className="h-5 w-5 text-rose-400" />;
    case 'data-engineer':
      return <Database className="h-5 w-5 text-blue-400" />;
    case 'software-architect':
      return <Cpu className="h-5 w-5 text-indigo-400" />;
    case 'full-stack':
      return <Code2 className="h-5 w-5 text-teal-400" />;
    default:
      return <Terminal className="h-5 w-5 text-zinc-300" />;
  }
};

const getAccentForRoadmap = (slug: string) => {
  switch (slug) {
    case 'frontend':
    case 'frontend-avanzato':
      return {
        border: 'group-hover:border-cyan-400/50',
        glow: 'rgba(6, 182, 212, 0.22)',
        badge: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
      };
    case 'backend':
    case 'backend-nodejs':
      return {
        border: 'group-hover:border-emerald-400/50',
        glow: 'rgba(16, 185, 129, 0.22)',
        badge: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
      };
    case 'ai-engineer':
    case 'machine-learning':
      return {
        border: 'group-hover:border-purple-400/50',
        glow: 'rgba(139, 92, 246, 0.26)',
        badge: 'text-purple-300 border-purple-500/30 bg-purple-500/10',
      };
    case 'cybersecurity':
      return {
        border: 'group-hover:border-rose-400/50',
        glow: 'rgba(244, 63, 94, 0.24)',
        badge: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
      };
    default:
      return {
        border: 'group-hover:border-indigo-400/50',
        glow: 'rgba(99, 102, 241, 0.22)',
        badge: 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10',
      };
  }
};

// Asymmetric Editorial Bento Span Pattern (12-column grid)
const BENTO_SPANS = [
  'md:col-span-7', // 01 Featured Wide
  'md:col-span-5', // 02 Companion
  'md:col-span-4', // 03 Trio Left
  'md:col-span-4', // 04 Trio Center
  'md:col-span-4', // 05 Trio Right
  'md:col-span-5', // 06 Companion
  'md:col-span-7', // 07 Featured Wide
  'md:col-span-6', // 08 Split Half
  'md:col-span-6', // 09 Split Half
  'md:col-span-4', // 10 Trio Left
  'md:col-span-4', // 11 Trio Center
  'md:col-span-4', // 12 Trio Right
];

const TiltBentoCard = ({
  roadmap,
  index,
  spanClass,
}: {
  roadmap: LocalRoadmap;
  index: number;
  spanClass: string;
}) => {
  const ref = useRef<HTMLAnchorElement>(null);
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x, { stiffness: 180, damping: 22 });
  const mouseYSpring = useSpring(y, { stiffness: 180, damping: 22 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ['5deg', '-5deg']);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ['-5deg', '5deg']);

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    x.set(mx / rect.width - 0.5);
    y.set(my / rect.height - 0.5);
    setSpot({
      x: (mx / rect.width) * 100,
      y: (my / rect.height) * 100,
    });
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const accent = getAccentForRoadmap(roadmap.slug);
  const indexLabel = String(index + 1).padStart(2, '0');

  return (
    <motion.a
      ref={ref}
      href={`/${roadmap.slug}`}
      data-cursor="view"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateY,
        rotateX,
        transformStyle: 'preserve-3d',
      }}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{
        duration: 0.55,
        delay: (index % 4) * 0.07,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`group relative flex min-h-[290px] cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#090913]/90 p-6 sm:p-8 transition-colors duration-500 ${accent.border} ${spanClass}`}
    >
      {/* Cursor Radial Spotlight */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(520px circle at ${spot.x}% ${spot.y}%, ${accent.glow}, transparent 65%)`,
        }}
      />

      {/* Oversized Kinetic Background Number */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-3 -bottom-6 font-display text-[6.5rem] leading-none font-black tracking-tighter text-white/[0.03] transition-all duration-500 group-hover:-translate-y-2 group-hover:text-white/[0.07] sm:text-[8rem]"
      >
        {indexLabel}
      </div>

      {/* Top Row: Index + Icon + Tag */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] shadow-inner transition-transform duration-300 group-hover:scale-110">
            {getIconForRoadmap(roadmap.slug)}
          </div>
          <div>
            <div className="font-mono text-[10px] tracking-[0.24em] text-zinc-500 uppercase">
              BLUEPRINT // {indexLabel}
            </div>
            <span
              className={`mt-0.5 inline-block rounded-full border px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-widest uppercase ${accent.badge}`}
            >
              {roadmap.tag}
            </span>
          </div>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 transition-all duration-300 group-hover:border-white/40 group-hover:bg-white group-hover:text-black">
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
      </div>

      {/* Middle Row: Title & Description */}
      <div className="relative z-10 my-6">
        <h3 className="font-display mb-2.5 text-2xl font-bold tracking-tight text-white transition-colors group-hover:text-cyan-200 sm:text-3xl">
          {roadmap.title}
        </h3>
        <p className="max-w-xl text-sm leading-relaxed font-light text-zinc-400 group-hover:text-zinc-300">
          {roadmap.description}
        </p>
      </div>

      {/* Bottom Row: Sub-Roadmap Topic Modules Preview */}
      <div className="relative z-10 border-t border-white/10 pt-4">
        <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-widest text-zinc-400 uppercase">
          <span>
            {roadmap.topics.length} MODULI INTERATTIVI INCL.
          </span>
          <span className="font-bold text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            APRI MAPPA →
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {roadmap.topics.slice(0, 4).map((t) => (
            <span
              key={t.title}
              className="rounded-lg border border-white/10 bg-black/50 px-2.5 py-1 font-mono text-[10px] text-zinc-300 transition-colors group-hover:border-white/20 group-hover:text-white"
            >
              {t.title}
            </span>
          ))}
          {roadmap.topics.length > 4 && (
            <span className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-purple-300">
              +{roadmap.topics.length - 4} altri
            </span>
          )}
        </div>
      </div>
    </motion.a>
  );
};

export function RoadmapsSlider() {
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const categories = [
    { id: 'ALL', label: 'TUTTI I PERCORSI (12)' },
    { id: 'Sviluppo Web', label: 'SVILUPPO WEB' },
    { id: 'Data & AI', label: 'DATA & AI' },
    { id: 'Infrastruttura', label: 'INFRASTRUTTURA & CLOUD' },
    { id: ' Architettura', label: 'ARCHITETTURA & SEC' },
  ];

  const filteredRoadmaps = LOCAL_ROADMAPS.filter((r) => {
    const matchesSearch =
      !searchQuery.trim() ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.topics.some((t) =>
        t.title.toLowerCase().includes(searchQuery.toLowerCase())
      );

    if (!matchesSearch) return false;
    if (activeFilter === 'ALL') return true;
    if (activeFilter === ' Architettura') {
      return (
        r.tag === 'Architettura' ||
        r.tag === 'Sicurezza' ||
        r.tag === 'Fondamenta'
      );
    }
    return r.tag === activeFilter;
  });

  return (
    <section
      id="roadmaps"
      className="relative w-full overflow-hidden bg-[#030307] py-24 sm:py-32"
      style={{ perspective: '1200px' }}
    >
      {/* Ambient Bioluminescence */}
      <div className="pointer-events-none absolute top-1/3 left-1/2 -z-0 h-[550px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-600/10 blur-[150px]" />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8">
        {/* Editorial Asymmetric Header */}
        <div className="mb-12 flex flex-col justify-between gap-8 border-b border-white/10 pb-10 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.25em] text-cyan-400 uppercase">
              <span>[002] CURATED ITALIAN BLUEPRINTS</span>
              <span className="h-1 w-1 rounded-full bg-cyan-400" />
              <span>INTERACTIVE MERMAID NODES</span>
            </div>
            <h2 className="font-display text-4xl font-black tracking-tight text-white uppercase sm:text-6xl">
              ARCHITETTURE{' '}
              <span className="bg-gradient-to-r from-purple-400 via-cyan-300 to-lime-300 bg-clip-text text-transparent">
                INTERATTIVE
              </span>
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtra modulo o percorso..."
                className="w-full rounded-full border border-white/15 bg-white/[0.04] py-2.5 pr-4 pl-10 font-mono text-xs text-white placeholder-zinc-500 backdrop-blur-xl focus:border-cyan-400 focus:outline-none sm:w-64"
              />
            </div>

            <a
              href="/roadmaps"
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 font-mono text-xs font-bold tracking-wider text-white uppercase transition-all hover:border-purple-400 hover:bg-purple-500/20"
            >
              <Layers className="h-3.5 w-3.5 text-purple-400" />
              <span>TUTTE LE 96 ROADMAPS →</span>
            </a>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mb-10 flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = activeFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveFilter(cat.id)}
                className={`cursor-pointer rounded-full border px-4 py-2 font-mono text-[10px] font-bold tracking-[0.18em] uppercase transition-all ${
                  active
                    ? 'border-cyan-400/60 bg-cyan-400/15 text-white shadow-[0_0_20px_rgba(6,182,212,0.25)]'
                    : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Asymmetric 12-Column Bento Matrix */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {filteredRoadmaps.map((roadmap, index) => (
            <TiltBentoCard
              key={roadmap.slug}
              roadmap={roadmap}
              index={index}
              spanClass={BENTO_SPANS[index % BENTO_SPANS.length]}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
