import { useEffect, useMemo, useState } from 'react';
import { cn } from '../../lib/classname.ts';
import { Filter, Search, X } from 'lucide-react';
import { CategoryFilterButton } from './CategoryFilterButton.tsx';
import { RoadmapCard, type RoadmapCardItem } from './RoadmapCard.tsx';
import { motion, AnimatePresence } from 'framer-motion';
import type { RoadmapSummary } from '../../lib/roadmaps.ts';
import { t, translateGroup, type Lang } from '../../i18n/ui.ts';

export interface RoadmapsPageProps {
  roadmaps: RoadmapSummary[];
  bestPractices: RoadmapSummary[];
  lang: Lang;
}

const GROUP_ORDER = [
  'Percorsi Personali',
  'Web Development',
  'Languages / Platforms',
  'Frameworks',
  'Mobile Development',
  'Databases',
  'Computer Science',
  'Machine Learning',
  'Management',
  'Game Development',
  'Design',
  'DevOps',
  'Blockchain',
  'Cyber Security',
  'Best Practices',
];

export function RoadmapsPage({
  roadmaps,
  bestPractices,
  lang,
}: RoadmapsPageProps) {
  const [activeGroup, setActiveGroup] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const allItems = useMemo(() => {
    const rmItems: Array<{
      item: RoadmapCardItem;
      group: string;
      otherGroups: string[];
    }> = roadmaps.map((r) => ({
      item: {
        slug: r.slug,
        title: r.frontmatter.title[lang],
        link: `/${r.slug}`,
        type: r.frontmatter.type,
        source: r.frontmatter.source,
      },
      group: r.frontmatter.group,
      otherGroups: r.frontmatter.otherGroups ?? [],
    }));

    const bpItems: Array<{
      item: RoadmapCardItem;
      group: string;
      otherGroups: string[];
    }> = bestPractices.map((bp) => ({
      item: {
        slug: bp.slug,
        title: bp.frontmatter.title[lang],
        link: `/best-practices/${bp.slug}`,
        type: 'best-practice',
        source: bp.frontmatter.source,
      },
      group: 'Best Practices',
      otherGroups: bp.frontmatter.otherGroups ?? [],
    }));

    return [...rmItems, ...bpItems];
  }, [roadmaps, bestPractices, lang]);

  const availableGroups = useMemo(() => {
    const present = new Set<string>();
    for (const entry of allItems) {
      present.add(entry.group);
    }
    return GROUP_ORDER.filter((g) => present.has(g)).concat(
      Array.from(present).filter((g) => !GROUP_ORDER.includes(g)),
    );
  }, [allItems]);

  // Default overview sections vs filtered group
  const visibleGroups = useMemo(() => {
    let base: Array<{ groupKey: string; label: string; items: RoadmapCardItem[] }> = [];

    if (activeGroup) {
      const matched = allItems
        .filter(
          (entry) =>
            entry.group === activeGroup || entry.otherGroups.includes(activeGroup),
        )
        .map((entry) => entry.item);

      if (matched.length > 0) {
        base = [
          {
            groupKey: activeGroup,
            label: translateGroup(activeGroup, lang),
            items: matched,
          },
        ];
      }
    } else {
      const personal = allItems
        .filter((e) => e.item.source === 'personal')
        .map((e) => e.item);
      const roles = allItems
        .filter((e) => e.item.source !== 'personal' && e.item.type === 'role')
        .map((e) => e.item);
      const skills = allItems
        .filter((e) => e.item.source !== 'personal' && e.item.type === 'skill')
        .map((e) => e.item);
      const bps = allItems
        .filter((e) => e.item.type === 'best-practice')
        .map((e) => e.item);

      base = [
        {
          groupKey: 'Percorsi Personali',
          label: translateGroup('Percorsi Personali', lang),
          items: personal,
        },
        {
          groupKey: 'roles',
          label: t(lang, 'home.roleHeading'),
          items: roles,
        },
        {
          groupKey: 'skills',
          label: t(lang, 'home.skillHeading'),
          items: skills,
        },
        {
          groupKey: 'Best Practices',
          label: translateGroup('Best Practices', lang),
          items: bps,
        },
      ].filter((g) => g.items.length > 0);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      base = base
        .map((g) => ({
          ...g,
          items: g.items.filter((r) => r.title.toLowerCase().includes(q)),
        }))
        .filter((g) => g.items.length > 0);
    }

    return base;
  }, [allItems, activeGroup, searchQuery, lang]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const g = params.get('g');
    if (g && availableGroups.includes(g)) {
      setActiveGroup(g);
    }
  }, [availableGroups]);

  const selectGroup = (groupKey: string) => {
    setActiveGroup(groupKey);
    setIsFilterOpen(false);
    const url = new URL(window.location.href);
    if (groupKey) {
      url.searchParams.set('g', groupKey);
    } else {
      url.searchParams.delete('g');
    }
    window.history.replaceState({}, '', url.toString());
  };

  return (
    <div className="min-h-screen border-t border-violet-500/15 bg-[#0D0D1F] py-12">
      <div className="relative mx-auto flex max-w-[1400px] flex-col gap-8 px-4 sm:px-8 lg:flex-row">
        <button
          onClick={() => setIsFilterOpen(!isFilterOpen)}
          id="filter-button"
          type="button"
          className={cn(
            'flex w-full cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#0A0A18] py-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800 lg:hidden',
            { 'mb-2': !isFilterOpen },
          )}
        >
          {!isFilterOpen ? (
            <Filter size={16} className="mr-2" />
          ) : (
            <X size={16} className="mr-2" />
          )}
          {t(lang, 'roadmaps.categoriesFilters')}
        </button>

        <div
          className={cn('w-full shrink-0 lg:w-[270px]', {
            'hidden lg:block': !isFilterOpen,
            block: isFilterOpen,
          })}
        >
          <div className="sticky top-24 rounded-2xl border border-white/10 bg-[#080816]/90 p-4 shadow-2xl backdrop-blur-xl">
            <div className="relative mb-4">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(lang, 'roadmaps.searchPlaceholder')}
                className="w-full rounded-xl border border-white/10 bg-black/50 py-2 pr-8 pl-9 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-slate-500 hover:text-white"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <h3 className="mb-3 px-2 font-mono text-[10px] font-bold tracking-[0.25em] text-slate-500 uppercase">
              {t(lang, 'roadmaps.filterDomain')}
            </h3>
            <div className="flex flex-col gap-1">
              <CategoryFilterButton
                onClick={() => selectGroup('')}
                category={t(lang, 'roadmaps.all')}
                selected={activeGroup === ''}
              />

              {availableGroups.map((groupKey) => (
                <CategoryFilterButton
                  key={groupKey}
                  onClick={() => selectGroup(groupKey)}
                  category={translateGroup(groupKey, lang)}
                  selected={activeGroup === groupKey}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex grow flex-col gap-10 overflow-hidden sm:pt-4">
          {visibleGroups.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#080814] p-12 text-center text-sm text-zinc-400">
              {t(lang, 'roadmaps.empty')}
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {visibleGroups.map((group) => (
                <motion.div
                  key={`${group.groupKey}-${group.items.length}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full"
                >
                  <h2 className="mb-4 flex items-center text-sm font-bold tracking-widest text-purple-400 uppercase">
                    <span className="mr-2 h-px w-8 bg-purple-500/50"></span>
                    {group.label}
                  </h2>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((roadmap) => (
                      <RoadmapCard
                        key={roadmap.link}
                        roadmap={roadmap}
                        lang={lang}
                      />
                    ))}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
}
