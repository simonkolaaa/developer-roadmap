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
import type { RoadmapSummary } from '../../lib/roadmaps';
import { localizePath, t, translateGroup, type Lang } from '../../i18n/ui';

export interface SliderRoadmapItem {
  slug: string;
  title: string;
  description: string;
  tag: string;
  moduleTitles: string[];
}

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
    case 'sviluppo-web-database':
    case 'data-engineer':
      return <Database className="h-5 w-5 text-blue-400" />;
    case 'software-architect':
    case 'programmazione-oggetti':
      return <Cpu className="h-5 w-5 text-indigo-400" />;
    case 'full-stack':
    case 'javascript':
      return <Code2 className="h-5 w-5 text-teal-400" />;
    default:
      return <Terminal className="h-5 w-5 text-zinc-300" />;
  }
};

const getAccentForRoadmap = (slug: string) => {
  switch (slug) {
    case 'frontend':
    case 'frontend-avanzato':
    case 'javascript':
      return {
        border: 'group-hover:border-cyan-400/50',
        glow: 'rgba(6, 182, 212, 0.22)',
        badge: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
      };
    case 'backend':
    case 'backend-nodejs':
    case 'python':
      return {
        border: 'group-hover:border-emerald-400/50',
        glow: 'rgba(16, 185, 129, 0.22)',
        badge: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
      };
    case 'maturita':
    case 'fondamenti-programmazione':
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

const BENTO_SPANS = [
  'md:col-span-7',
  'md:col-span-5',
  'md:col-span-4',
  'md:col-span-4',
  'md:col-span-4',
  'md:col-span-5',
  'md:col-span-7',
  'md:col-span-6',
  'md:col-span-6',
  'md:col-span-4',
  'md:col-span-4',
  'md:col-span-4',
];

const TiltBentoCard = ({
  roadmap,
  index,
  spanClass,
  lang,
}: {
  roadmap: SliderRoadmapItem;
  index: number;
  spanClass: string;
  lang: Lang;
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
      href={localizePath(`/${roadmap.slug}`, lang)}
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
      className={`group relative flex min-h-[290px] cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#090913]/90 p-6 transition-colors duration-500 sm:p-8 ${accent.border} ${spanClass}`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(520px circle at ${spot.x}% ${spot.y}%, ${accent.glow}, transparent 65%)`,
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-3 -bottom-6 font-display text-[6.5rem] leading-none font-black tracking-tighter text-white/[0.03] transition-all duration-500 group-hover:-translate-y-2 group-hover:text-white/[0.07] sm:text-[8rem]"
      >
        {indexLabel}
      </div>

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

      <div className="relative z-10 my-6">
        <h3 className="font-display mb-2.5 text-2xl font-bold tracking-tight text-white transition-colors group-hover:text-cyan-200 sm:text-3xl">
          {roadmap.title}
        </h3>
        <p className="max-w-xl text-sm leading-relaxed font-light text-zinc-400 group-hover:text-zinc-300">
          {roadmap.description}
        </p>
      </div>

      <div className="relative z-10 border-t border-white/10 pt-4">
        <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-widest text-zinc-400 uppercase">
          <span>
            {roadmap.moduleTitles.length}{' '}
            {lang === 'en' ? 'INTERACTIVE MODULES' : 'MODULI INTERATTIVI'}
          </span>
          <span className="font-bold text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            {lang === 'en' ? 'OPEN MAP →' : 'APRI MAPPA →'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {roadmap.moduleTitles.slice(0, 4).map((title) => (
            <span
              key={title}
              className="rounded-lg border border-white/10 bg-black/50 px-2.5 py-1 font-mono text-[10px] text-zinc-300 transition-colors group-hover:border-white/20 group-hover:text-white"
            >
              {title}
            </span>
          ))}
          {roadmap.moduleTitles.length > 4 && (
            <span className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-purple-300">
              +{roadmap.moduleTitles.length - 4}{' '}
              {lang === 'en' ? 'more' : 'altri'}
            </span>
          )}
        </div>
      </div>
    </motion.a>
  );
};

export function RoadmapsSlider({
  items,
  totalCount,
  lang,
}: {
  items: SliderRoadmapItem[];
  totalCount: number;
  lang: Lang;
}) {
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const tags = Array.from(new Set(items.map((i) => i.tag)));

  const filteredRoadmaps = items.filter((r) => {
    const matchesSearch =
      !searchQuery.trim() ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.moduleTitles.some((m) =>
        m.toLowerCase().includes(searchQuery.toLowerCase()),
      );

    if (!matchesSearch) return false;
    if (activeFilter === 'ALL') return true;
    return r.tag === activeFilter;
  });

  return (
    <section
      id="roadmaps"
      className="relative w-full overflow-hidden bg-[#030307] py-24 sm:py-32"
      style={{ perspective: '1200px' }}
    >
      <div className="pointer-events-none absolute top-1/3 left-1/2 -z-0 h-[550px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-600/10 blur-[150px]" />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="mb-12 flex flex-col justify-between gap-8 border-b border-white/10 pb-10 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.25em] text-cyan-400 uppercase">
              <span>[002] {translateGroup('Percorsi Personali', lang).toUpperCase()}</span>
              <span className="h-1 w-1 rounded-full bg-cyan-400" />
              <span>IT_NOTES &amp; MERMAID</span>
            </div>
            <h2 className="font-display text-4xl font-black tracking-tight text-white uppercase sm:text-6xl">
              {lang === 'en' ? 'PERSONAL ' : 'ARCHITETTURE '}
              <span className="bg-gradient-to-r from-purple-400 via-cyan-300 to-lime-300 bg-clip-text text-transparent">
                {lang === 'en' ? 'BLUEPRINTS' : 'INTERATTIVE'}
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
                placeholder={t(lang, 'roadmaps.searchPlaceholder')}
                className="w-full rounded-full border border-white/15 bg-white/[0.04] py-2.5 pr-4 pl-10 font-mono text-xs text-white placeholder-zinc-500 backdrop-blur-xl focus:border-cyan-400 focus:outline-none sm:w-64"
              />
            </div>

            <a
              href={localizePath('/roadmaps', lang)}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 font-mono text-xs font-bold tracking-wider text-white uppercase transition-all hover:border-purple-400 hover:bg-purple-500/20"
            >
              <Layers className="h-3.5 w-3.5 text-purple-400" />
              <span>
                {t(lang, 'roadmaps.all').toUpperCase()} ({totalCount}) →
              </span>
            </a>
          </div>
        </div>

        <div className="mb-10 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveFilter('ALL')}
            className={`cursor-pointer rounded-full border px-4 py-2 font-mono text-[10px] font-bold tracking-[0.18em] uppercase transition-all ${
              activeFilter === 'ALL'
                ? 'border-cyan-400/60 bg-cyan-400/15 text-white shadow-[0_0_20px_rgba(6,182,212,0.25)]'
                : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/25 hover:text-zinc-200'
            }`}
          >
            {lang === 'en' ? `ALL (${items.length})` : `TUTTI (${items.length})`}
          </button>
          {tags.map((tag) => {
            const active = activeFilter === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveFilter(tag)}
                className={`cursor-pointer rounded-full border px-4 py-2 font-mono text-[10px] font-bold tracking-[0.18em] uppercase transition-all ${
                  active
                    ? 'border-cyan-400/60 bg-cyan-400/15 text-white shadow-[0_0_20px_rgba(6,182,212,0.25)]'
                    : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {filteredRoadmaps.map((roadmap, index) => (
            <TiltBentoCard
              key={roadmap.slug}
              roadmap={roadmap}
              index={index}
              spanClass={BENTO_SPANS[index % BENTO_SPANS.length]}
              lang={lang}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export function buildSliderItems(
  roadmaps: RoadmapSummary[],
  lang: Lang,
): SliderRoadmapItem[] {
  return roadmaps
    .filter((r) => r.frontmatter.source === 'personal')
    .map((r) => ({
      slug: r.slug,
      title: r.frontmatter.title[lang],
      description: r.frontmatter.brief[lang],
      tag: r.frontmatter.type === 'role' ? t(lang, 'roadmaps.role') : t(lang, 'roadmaps.skill'),
      moduleTitles: r.frontmatter.otherGroups.length > 0
        ? [translateGroup(r.frontmatter.group, lang), ...r.frontmatter.otherGroups.map((g) => translateGroup(g, lang))]
        : [translateGroup(r.frontmatter.group, lang)],
    }));
}
