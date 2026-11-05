import { useEffect, useState } from 'react';
import { cn } from '../../lib/classname.ts';
import { Filter, Search, X } from 'lucide-react';
import { CategoryFilterButton } from './CategoryFilterButton.tsx';
import {
  deleteUrlParam,
  getUrlParams,
  setUrlParams,
} from '../../lib/browser.ts';
import { RoadmapCard } from './RoadmapCard.tsx';
import type { AllowedMemberRoles } from '../ShareOptions/ShareTeamMemberList.tsx';
import { motion, AnimatePresence } from 'framer-motion';
import { LOCAL_ROADMAPS } from '../../data/local-roadmaps.ts';

export type UserProgressResponse = {
  resourceId: string;
  resourceType: 'roadmap' | 'best-practice';
  resourceTitle: string;
  isFavorite: boolean;
  done: number;
  learning: number;
  skipped: number;
  total: number;
  updatedAt: Date;
  isCustomResource: boolean;
  roadmapSlug?: string;
  team?: {
    name: string;
    id: string;
    role: AllowedMemberRoles;
  };
}[];

const groupNames = [
  'Percorsi Personali (IT)',
  'Absolute Beginners',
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

type AllowGroupNames = (typeof groupNames)[number];

export type GroupType = {
  group: AllowGroupNames;
  roadmaps: {
    title: string;
    link: string;
    type: 'role' | 'skill' | 'best-practice';
    otherGroups?: AllowGroupNames[];
  }[];
};

const groups: GroupType[] = [
  {
    group: 'Percorsi Personali (IT)',
    roadmaps: LOCAL_ROADMAPS.map((r) => ({
      title: r.title.card,
      link: `/${r.slug}`,
      type: r.type,
    })),
  },
  {
    group: 'Absolute Beginners',
    roadmaps: [
      {
        title: 'Frontend Beginner',
        link: '/frontend?r=frontend-beginner',
        type: 'role',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Backend Beginner',
        link: '/backend?r=backend-beginner',
        type: 'role',
        otherGroups: ['Web Development'],
      },
      {
        title: 'DevOps Beginner',
        link: '/devops?r=devops-beginner',
        type: 'role',
        otherGroups: ['Web Development'],
      },
    ],
  },
  {
    group: 'Web Development',
    roadmaps: [
      {
        title: 'Frontend',
        link: '/frontend',
        type: 'role',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Backend',
        link: '/backend',
        type: 'role',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Full Stack',
        link: '/full-stack',
        type: 'role',
        otherGroups: ['Web Development', 'Absolute Beginners'],
      },
      {
        title: 'API Design',
        link: '/api-design',
        type: 'role',
        otherGroups: ['Web Development'],
      },
      {
        title: 'QA',
        link: '/qa',
        type: 'role',
      },
      {
        title: 'GraphQL',
        link: '/graphql',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Git and GitHub',
        link: '/git-github',
        type: 'skill',
        otherGroups: ['Web Development', 'DevOps'],
      },
    ],
  },
  {
    group: 'Frameworks',
    roadmaps: [
      {
        title: 'React',
        link: '/react',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Vue',
        link: '/vue',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Angular',
        link: '/angular',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Next.js',
        link: '/nextjs',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Spring Boot',
        link: '/spring-boot',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'ASP.NET Core',
        link: '/aspnet-core',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Laravel',
        link: '/laravel',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
    ],
  },
  {
    group: 'Languages / Platforms',
    roadmaps: [
      {
        title: 'HTML',
        link: '/html',
        type: 'skill',
        otherGroups: ['Web Development', 'Absolute Beginners'],
      },
      {
        title: 'CSS',
        link: '/css',
        type: 'skill',
        otherGroups: ['Web Development', 'Absolute Beginners'],
      },
      {
        title: 'JavaScript',
        link: '/javascript',
        type: 'skill',
        otherGroups: [
          'Web Development',
          'DevOps',
          'Mobile Development',
          'Absolute Beginners',
        ],
      },
      {
        title: 'Kotlin',
        link: '/kotlin',
        type: 'skill',
        otherGroups: ['Web Development', 'DevOps', 'Mobile Development'],
      },
      {
        title: 'Swift & Swift-UI',
        link: '/swift-ui',
        type: 'skill',
        otherGroups: ['Mobile Development'],
      },
      {
        title: 'TypeScript',
        link: '/typescript',
        type: 'skill',
        otherGroups: ['Web Development', 'Mobile Development'],
      },
      {
        title: 'Node.js',
        link: '/nodejs',
        type: 'skill',
        otherGroups: ['Web Development', 'DevOps', 'Absolute Beginners'],
      },
      {
        title: 'PHP',
        link: '/php',
        type: 'skill',
        otherGroups: ['Web Development', 'DevOps', 'Absolute Beginners'],
      },
      {
        title: 'C++',
        link: '/cpp',
        type: 'skill',
      },
      {
        title: 'Go',
        link: '/golang',
        type: 'skill',
        otherGroups: ['Web Development', 'DevOps', 'Absolute Beginners'],
      },
      {
        title: 'Rust',
        link: '/rust',
        type: 'skill',
        otherGroups: ['Web Development', 'DevOps'],
      },
      {
        title: 'Python',
        link: '/python',
        type: 'skill',
        otherGroups: ['Web Development', 'DevOps'],
      },
      {
        title: 'Java',
        link: '/java',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'SQL',
        link: '/sql',
        type: 'skill',
        otherGroups: ['Web Development', 'Databases', 'DevOps'],
      },
      {
        title: 'Shell / Bash',
        link: '/shell-bash',
        type: 'skill',
        otherGroups: ['Web Development', 'DevOps'],
      },
    ],
  },
  {
    group: 'DevOps',
    roadmaps: [
      {
        title: 'DevOps',
        link: '/devops',
        type: 'role',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Docker',
        link: '/docker',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Kubernetes',
        link: '/kubernetes',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'AWS',
        link: '/aws',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Cloudflare',
        link: '/cloudflare',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Linux',
        link: '/linux',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Terraform',
        link: '/terraform',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
    ],
  },
  {
    group: 'Mobile Development',
    roadmaps: [
      {
        title: 'Android',
        link: '/android',
        type: 'role',
      },
      {
        title: 'iOS',
        link: '/ios',
        type: 'role',
      },
      {
        title: 'React Native',
        link: '/react-native',
        type: 'skill',
      },
      {
        title: 'Flutter',
        link: '/flutter',
        type: 'skill',
      },
    ],
  },
  {
    group: 'Databases',
    roadmaps: [
      {
        title: 'PostgreSQL',
        link: '/postgresql-dba',
        type: 'role',
        otherGroups: ['Web Development'],
      },
      {
        title: 'MongoDB',
        link: '/mongodb',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Redis',
        link: '/redis',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
    ],
  },
  {
    group: 'Computer Science',
    roadmaps: [
      {
        title: 'Computer Science',
        link: '/computer-science',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Data Structures',
        link: '/datastructures-and-algorithms',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'System Design',
        link: '/system-design',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Design and Architecture',
        link: '/software-design-architecture',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Software Architect',
        link: '/software-architect',
        type: 'role',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Code Review',
        link: '/code-review',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Technical Writer',
        link: '/technical-writer',
        type: 'role',
      },
      {
        title: 'DevRel Engineer',
        link: '/devrel',
        type: 'role',
      },
    ],
  },
  {
    group: 'Machine Learning',
    roadmaps: [
      {
        title: 'Machine Learning',
        link: '/machine-learning',
        type: 'role',
      },
      {
        title: 'AI and Data Scientist',
        link: '/ai-data-scientist',
        type: 'role',
      },
      {
        title: 'AI Engineer',
        link: '/ai-engineer',
        type: 'role',
      },
      {
        title: 'AI Agents',
        link: '/ai-agents',
        type: 'role',
      },
      {
        title: 'AI Red Teaming',
        link: '/ai-red-teaming',
        type: 'skill',
      },
      {
        title: 'Data Analyst',
        link: '/data-analyst',
        type: 'role',
      },
      {
        title: 'BI Analyst',
        link: '/bi-analyst',
        type: 'role',
      },
      {
        title: 'Data Engineer',
        link: '/data-engineer',
        type: 'role',
      },
      {
        title: 'MLOps',
        link: '/mlops',
        type: 'role',
      },
      {
        title: 'Prompt Engineering',
        link: '/prompt-engineering',
        type: 'skill',
      },
    ],
  },
  {
    group: 'Management',
    roadmaps: [
      {
        title: 'Product Manager',
        link: '/product-manager',
        type: 'role',
      },
      {
        title: 'Engineering Manager',
        link: '/engineering-manager',
        type: 'role',
      },
    ],
  },
  {
    group: 'Game Development',
    roadmaps: [
      {
        title: 'Client Side Game Dev.',
        link: '/game-developer',
        type: 'role',
      },
      {
        title: 'Server Side Game Dev.',
        link: '/server-side-game-developer',
        type: 'role',
      },
    ],
  },
  {
    group: 'Design',
    roadmaps: [
      {
        title: 'UX Design',
        link: '/ux-design',
        type: 'role',
      },
      {
        title: 'Design System',
        link: '/design-system',
        type: 'skill',
        otherGroups: ['Web Development'],
      },
    ],
  },
  {
    group: 'Blockchain',
    roadmaps: [
      {
        title: 'Blockchain',
        link: '/blockchain',
        type: 'role',
      },
    ],
  },
  {
    group: 'Cyber Security',
    roadmaps: [
      {
        title: 'Cyber Security',
        link: '/cyber-security',
        type: 'role',
      },
    ],
  },
  {
    group: 'Best Practices',
    roadmaps: [
      {
        title: 'Backend Performance',
        link: '/best-practices/backend-performance',
        type: 'best-practice',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Frontend Performance',
        link: '/best-practices/frontend-performance',
        type: 'best-practice',
        otherGroups: ['Web Development'],
      },
      {
        title: 'Code Review',
        link: '/best-practices/code-review',
        type: 'best-practice',
        otherGroups: ['Web Development'],
      },
      {
        title: 'AWS',
        link: '/best-practices/aws',
        type: 'best-practice',
        otherGroups: ['Web Development', 'DevOps'],
      },
      {
        title: 'API Security',
        link: '/best-practices/api-security',
        type: 'best-practice',
        otherGroups: ['Web Development'],
      },
    ],
  },
];

const personalRoadmaps = groups[0].roadmaps;
const roleRoadmaps = groups
  .slice(1)
  .flatMap((group) =>
    group.roadmaps.filter((roadmap) => roadmap.type === 'role'),
  );
const skillRoadmaps = groups
  .slice(1)
  .flatMap((group) =>
    group.roadmaps.filter((roadmap) => roadmap.type === 'skill'),
  );
const bestPracticeRoadmaps = groups
  .slice(1)
  .flatMap((group) =>
    group.roadmaps.filter((roadmap) => roadmap.type === 'best-practice'),
  );

const allGroups = [
  {
    group: 'Percorsi Personali (IT)',
    roadmaps: personalRoadmaps,
  },
  {
    group: 'Role Based Roadmaps',
    roadmaps: roleRoadmaps,
  },
  {
    group: 'Skill Based Roadmaps',
    roadmaps: skillRoadmaps,
  },
  {
    group: 'Best Practices',
    roadmaps: bestPracticeRoadmaps,
  },
];

export function RoadmapsPage() {
  const [activeGroup, setActiveGroup] = useState<AllowGroupNames>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleGroups, setVisibleGroups] = useState<GroupType[]>(allGroups);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  useEffect(() => {
    let base: GroupType[] = allGroups;

    if (activeGroup) {
      const group = groups.find((group) => group.group === activeGroup);
      if (group) {
        const otherGroups = groups.filter((g) => {
          return (
            g.group !== group.group &&
            g.roadmaps.some((roadmap) => {
              return roadmap.otherGroups?.includes(group.group);
            })
          );
        });

        base = [
          group,
          ...otherGroups.map((g) => ({
            ...g,
            roadmaps: g.roadmaps.filter((roadmap) =>
              roadmap.otherGroups?.includes(group.group),
            ),
          })),
        ];
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      base = base
        .map((g) => ({
          ...g,
          roadmaps: g.roadmaps.filter((r) =>
            r.title.toLowerCase().includes(q),
          ),
        }))
        .filter((g) => g.roadmaps.length > 0);
    }

    setVisibleGroups(base);
  }, [activeGroup, searchQuery]);

  useEffect(() => {
    const { g } = getUrlParams() as { g: AllowGroupNames };
    if (!g) {
      return;
    }

    setActiveGroup(g);
  }, []);

  return (
    <div className="border-t border-white/10 bg-[#05050B] py-12 min-h-screen">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8 relative flex flex-col gap-8 lg:flex-row">
        <button
          onClick={() => setIsFilterOpen(!isFilterOpen)}
          id="filter-button"
          className={cn(
            'flex w-full items-center justify-center rounded-xl border border-white/10 bg-[#0A0A18] py-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800 lg:hidden cursor-pointer',
            { 'mb-2': !isFilterOpen }
          )}
        >
          {!isFilterOpen ? <Filter size={16} className="mr-2" /> : <X size={16} className="mr-2" />}
          Categorie &amp; Filtri
        </button>

        <div
          className={cn(
            'w-full lg:w-[270px] shrink-0',
            {
              'hidden lg:block': !isFilterOpen,
              'block': isFilterOpen,
            }
          )}
        >
          <div className="sticky top-24 rounded-2xl border border-white/10 bg-[#080816]/90 p-4 shadow-2xl backdrop-blur-xl">
            <div className="relative mb-4">
              <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cerca roadmap..."
                className="w-full rounded-xl border border-white/10 bg-black/50 py-2 pr-8 pl-9 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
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

            <h3 className="mb-3 px-2 font-mono text-[10px] font-bold tracking-[0.25em] text-slate-500 uppercase">
              // FILTER BY DOMAIN
            </h3>
            <div className="flex flex-col gap-1">
              <CategoryFilterButton
                onClick={() => {
                  setActiveGroup('');
                  setIsFilterOpen(false);
                  deleteUrlParam('g');
                }}
                category={'All Roadmaps'}
                selected={activeGroup === ''}
              />

              {groups.map((group) => (
                <CategoryFilterButton
                  key={group.group}
                  onClick={() => {
                    setActiveGroup(group.group);
                    setIsFilterOpen(false);
                    document?.getElementById('filter-button')?.scrollIntoView();
                    setUrlParams({ g: group.group });
                  }}
                  category={group.group}
                  selected={activeGroup === group.group}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex grow flex-col gap-10 sm:pt-4 overflow-hidden">
          <AnimatePresence mode="popLayout">
            {visibleGroups.map((group) => (
              <motion.div
                key={`${group.group}-${group.roadmaps.length}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="w-full"
              >
                <h2 className="mb-4 flex items-center text-sm font-bold tracking-widest text-purple-400 uppercase">
                  <span className="mr-2 h-px w-8 bg-purple-500/50"></span>
                  {group.group}
                </h2>

                <motion.div
                  variants={{
                    hidden: { opacity: 0 },
                    visible: {
                      opacity: 1,
                      transition: {
                        staggerChildren: 0.04,
                      },
                    },
                  }}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
                >
                  {group.roadmaps.map((roadmap) => (
                    <motion.div
                      variants={{
                        hidden: { opacity: 0, y: 15 },
                        visible: {
                          opacity: 1,
                          y: 0,
                          transition: {
                            type: 'spring',
                            damping: 25,
                            stiffness: 300,
                          },
                        },
                      }}
                      key={roadmap.link}
                    >
                      <RoadmapCard roadmap={roadmap} />
                    </motion.div>
                  ))}
                </motion.div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
