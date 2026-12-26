import { useEffect, useMemo, useState } from 'react';
import { cn } from '../../lib/classname.ts';
import { Filter, Search, X } from 'lucide-react';
import { CategoryFilterButton } from './CategoryFilterButton.tsx';
import { RoadmapCard, type RoadmapCardItem } from './RoadmapCard.tsx';
import type { RoadmapSummary } from '../../lib/roadmaps.ts';
import { t, translateGroup, type Lang } from '../../i18n/ui.ts';

export interface RoadmapsPageProps {
  roadmaps: RoadmapSummary[];
  bestPractices: RoadmapSummary[];
  lang: Lang;
}

const GROUP_ORDER = [
  'Percorsi Personali',
  'Sistemi & Reti',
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
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const allItems = useMemo(() => {
    const rmItems: Array<{
      item: RoadmapCardItem;
      groups: string[];
    }> = roadmaps.map((r) => ({
      item: {
        slug: r.slug,
        title: r.frontmatter.title[lang],
        link: `/${r.slug}`,
        type: r.frontmatter.type === 'role' ? 'role' : 'skill',
        source: r.frontmatter.source,
        topicCount: r.topicCount,
      },
      groups: [r.frontmatter.group, ...(r.frontmatter.otherGroups ?? [])],
    }));

    const bpItems: Array<{
      item: RoadmapCardItem;
      groups: string[];
    }> = bestPractices.map((bp) => ({
      item: {
        slug: bp.slug,
        title: bp.frontmatter.title[lang],
        link: `/best-practices/${bp.slug}`,
        type: 'best-practice',
        source: bp.frontmatter.source,
        topicCount: bp.topicCount,
      },
      groups: ['Best Practices'],
    }));

    return [...rmItems, ...bpItems];
  }, [roadmaps, bestPractices, lang]);

  const groupCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of allItems) {
      const uniqueGroups = new Set(entry.groups);
      for (const g of uniqueGroups) {
        map.set(g, (map.get(g) ?? 0) + 1);
      }
    }
    return map;
  }, [allItems]);

  const availableGroups = useMemo(() => {
    const set = new Set<string>(groupCounts.keys());
    const ordered = GROUP_ORDER.filter((g) => set.has(g));
    const extras = [...set].filter((g) => !GROUP_ORDER.includes(g)).sort();
    return [...ordered, ...extras];
  }, [groupCounts]);

  const sections = useMemo(() => {
    let base: Array<{ groupKey: string; label: string; items: RoadmapCardItem[] }> = [];

    if (activeGroup) {
      const matched = allItems
        .filter((e) => e.groups.includes(activeGroup))
        .map((e) => e.item);
      base = [
        {
          groupKey: activeGroup,
          label: translateGroup(activeGroup, lang),
          items: matched,
        },
      ];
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
          items: g.items.filter(
            (r) =>
              r.title.toLowerCase().includes(q) ||
              r.slug.toLowerCase().includes(q),
          ),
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
    <div className="min-h-screen bg-[#090A14] py-10 pb-24">
      <div className="container-lg relative flex flex-col gap-8 lg:flex-row">
        {/* Mobile filter toggle */}
        <button
          onClick={() => setIsFilterOpen(!isFilterOpen)}
          id="filter-button"
          type="button"
          aria-expanded={isFilterOpen}
          aria-controls="roadmaps-filter-sidebar"
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl border border-white/[0.12] bg-[#0F1120] py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-violet-400/50 lg:hidden"
        >
          {!isFilterOpen ? (
            <Filter size={16} className="mr-2" />
          ) : (
            <X size={16} className="mr-2" />
          )}
          {t(lang, 'roadmaps.categoriesFilters')}
        </button>

        {/* Left sticky sidebar */}
        <aside
          id="roadmaps-filter-sidebar"
          className={cn('w-full shrink-0 lg:sticky lg:top-24 lg:w-[260px] lg:self-start', {
            'hidden lg:block': !isFilterOpen,
            block: isFilterOpen,
          })}
        >
          <div className="rounded-2xl border border-white/[0.08] bg-[#0F1120] p-4">
            <div className="relative mb-4">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(lang, 'roadmaps.searchPlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-white/[0.1] bg-[#090A14] py-2 pr-3 pl-9 text-base text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="mb-2 px-1 font-mono text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
              {t(lang, 'roadmaps.filterDomain')}
            </div>

            <div className="max-h-[60vh] overflow-y-auto pr-1">
              <CategoryFilterButton
                category={t(lang, 'roadmaps.all')}
                count={allItems.length}
                selected={activeGroup === ''}
                onClick={() => selectGroup('')}
              />
              {availableGroups.map((g) => (
                <CategoryFilterButton
                  key={g}
                  category={translateGroup(g, lang)}
                  count={groupCounts.get(g) ?? 0}
                  selected={activeGroup === g}
                  onClick={() => selectGroup(g)}
                />
              ))}
            </div>
          </div>
        </aside>

        {/* Results grid */}
        <div className="min-w-0 flex-1 space-y-10">
          {sections.length === 0 ? (
            <div className="surface-card p-12 text-center text-sm text-slate-400">
              {t(lang, 'roadmaps.empty')}
            </div>
          ) : (
            sections.map((section) => (
              <section key={section.groupKey}>
                <div className="mb-4 flex items-end justify-between border-b border-white/[0.08] pb-3">
                  <h2 className="font-space-grotesk text-xl font-bold tracking-tight text-white sm:text-2xl">
                    {section.label}
                  </h2>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {section.items.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {section.items.map((item) => (
                    <RoadmapCard
                      key={`${section.groupKey}-${item.type}-${item.slug}`}
                      roadmap={item}
                      lang={lang}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
