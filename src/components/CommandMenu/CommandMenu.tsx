import {
  Fragment,
  type ReactElement,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useKeydown } from '../../hooks/use-keydown';
import { useOutsideClick } from '../../hooks/use-outside-click';
import { BestPracticesIcon } from '../ReactIcons/BestPracticesIcon.tsx';
import { RoadmapIcon } from '../ReactIcons/RoadmapIcon.tsx';
import { HomeIcon } from '../ReactIcons/HomeIcon.tsx';
import { VideoIcon } from '../ReactIcons/VideoIcon.tsx';
import { cn } from '../../lib/classname.ts';
import { localizePath, type Lang } from '../../i18n/ui';
import { Search, Sparkles, ArrowUpRight, X } from 'lucide-react';

export type PageType = {
  id: string;
  url: string;
  title: string;
  titleEn?: string;
  group: string;
  icon?: ReactElement;
  isProtected?: boolean;
  metadata?: Record<string, any>;
};

function buildDefaultPages(lang: Lang): PageType[] {
  return [
    {
      id: 'home',
      url: localizePath('/', lang),
      title: 'Home — Dev.Roadmaps',
      group: lang === 'en' ? 'Navigation' : 'Navigazione',
      icon: <HomeIcon className="mr-2.5 h-4 w-4 stroke-2 text-cyan-400" />,
    },
    {
      id: 'ai-generator',
      url: localizePath('/ai', lang),
      title: lang === 'en' ? 'Roadmap Builder & AI' : 'Generatore Roadmap & AI',
      group: lang === 'en' ? 'Navigation' : 'Navigazione',
      icon: <Sparkles className="mr-2.5 h-4 w-4 text-purple-400" />,
    },
    {
      id: 'roadmaps',
      url: localizePath('/roadmaps', lang),
      title: lang === 'en' ? 'Full Roadmaps Archive' : 'Catalogo Completo Roadmaps',
      group: lang === 'en' ? 'Navigation' : 'Navigazione',
      icon: <RoadmapIcon className="mr-2.5 h-4 w-4 stroke-2 text-cyan-400" />,
    },
    {
      id: 'my-roadmap',
      url: localizePath('/my-roadmap', lang),
      title: lang === 'en' ? 'My Custom Maps' : 'Le Mie Mappe Salvate',
      group: lang === 'en' ? 'Navigation' : 'Navigazione',
      icon: <RoadmapIcon className="mr-2.5 h-4 w-4 stroke-2 text-cyan-400" />,
    },
    {
      id: 'best-practices',
      url: localizePath('/best-practices', lang),
      title: 'Engineering Best Practices',
      group: lang === 'en' ? 'Navigation' : 'Navigazione',
      icon: (
        <BestPracticesIcon className="mr-2.5 h-4 w-4 stroke-2 text-emerald-400" />
      ),
    },
    {
      id: 'videos',
      url: localizePath('/videos', lang),
      title: lang === 'en' ? 'Masterclasses & Tech Videos' : 'Masterclass & Video Tecnici',
      group: lang === 'en' ? 'Navigation' : 'Navigazione',
      icon: <VideoIcon className="mr-2.5 h-4 w-4 stroke-2 text-purple-400" />,
    },
    {
      id: 'changelog',
      url: localizePath('/changelog', lang),
      title: 'Changelog',
      group: lang === 'en' ? 'Navigation' : 'Navigazione',
      icon: <RoadmapIcon className="mr-2.5 h-4 w-4 stroke-2 text-zinc-400" />,
    },
    {
      id: 'about',
      url: localizePath('/about', lang),
      title: 'About — Dev.Roadmaps',
      group: lang === 'en' ? 'Navigation' : 'Navigazione',
      icon: <HomeIcon className="mr-2.5 h-4 w-4 stroke-2 text-zinc-400" />,
    },
  ];
}

export function CommandMenu({ lang = 'it' }: { lang?: Lang }) {
  const defaultPages = buildDefaultPages(lang);
  const inputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const [isActive, setIsActive] = useState(false);
  const [allPages, setAllPages] = useState<PageType[]>([]);
  const [searchResults, setSearchResults] = useState<PageType[]>(defaultPages);
  const [searchedText, setSearchedText] = useState('');
  const [activeCounter, setActiveCounter] = useState(0);

  useKeydown('mod_k', () => {
    setIsActive(true);
  });

  useOutsideClick(modalRef, () => {
    setSearchedText('');
    setIsActive(false);
  });

  useEffect(() => {
    function handleToggleTopic() {
      setIsActive(true);
    }

    window.addEventListener('command.k', handleToggleTopic);
    return () => {
      window.removeEventListener('command.k', handleToggleTopic);
    };
  }, []);

  useEffect(() => {
    if (!isActive) return;
    getAllPages();
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchedText('');
        setIsActive(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isActive]);

  async function getAllPages() {
    if (allPages.length > 0) return allPages;

    let response: PageType[] | null = null;
    try {
      const res = await fetch('/search-index.json');
      if (res.ok) response = await res.json();
    } catch {
      response = null;
    }
    if (!response || !Array.isArray(response)) {
      return defaultPages;
    }

    const mapped = response.map((p) => ({
      ...p,
      title: lang === 'en' && p.titleEn ? p.titleEn : p.title,
      url: localizePath(p.url, lang),
    }));
    const combined = [...defaultPages, ...mapped];
    setAllPages(combined);
    return combined;
  }

  useEffect(() => {
    if (!searchedText) {
      setSearchResults(defaultPages);
      return;
    }

    const normalizedSearchText = searchedText.trim().toLowerCase();
    getAllPages().then((unfilteredPages = defaultPages) => {
      const filteredPages = unfilteredPages
        .filter((currPage: PageType) => {
          return (
            currPage.title.toLowerCase().includes(normalizedSearchText) ||
            currPage.id.toLowerCase().includes(normalizedSearchText)
          );
        })
        .slice(0, 12);

      setActiveCounter(0);
      setSearchResults(filteredPages);
    });
  }, [searchedText]);

  if (!isActive) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-start justify-center overflow-y-auto bg-black/75 p-4 pt-20 backdrop-blur-md sm:pt-28">
      <div
        ref={modalRef}
        className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-white/15 bg-[#080812]/95 text-white shadow-[0_30px_100px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <Search className="h-4 w-4 shrink-0 text-cyan-400" />
          <input
            ref={inputRef}
            autoFocus={true}
            type="text"
            value={searchedText}
            className="w-full bg-transparent text-base text-white placeholder-slate-500 focus:outline-none"
            placeholder={
              lang === 'en'
                ? 'Search roadmaps, best practices or videos...'
                : 'Cerca tra roadmaps, best practices o video...'
            }
            autoComplete="off"
            onChange={(e) => setSearchedText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                const canGoNext = activeCounter < searchResults.length - 1;
                setActiveCounter(canGoNext ? activeCounter + 1 : 0);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const canGoPrev = activeCounter > 0;
                setActiveCounter(
                  canGoPrev ? activeCounter - 1 : searchResults.length - 1
                );
              } else if (e.key === 'Tab') {
                e.preventDefault();
              } else if (e.key === 'Escape') {
                setSearchedText('');
                setIsActive(false);
              } else if (e.key === 'Enter') {
                const activePage = searchResults[activeCounter];
                if (activePage) {
                  window.location.href = activePage.url;
                }
              }
            }}
          />
          <button
            type="button"
            onClick={() => {
              setSearchedText('');
              setIsActive(false);
            }}
            className="cursor-pointer rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-400 hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-3">
          {searchResults.length === 0 && (
            <div className="py-10 text-center font-mono text-xs text-zinc-500">
              Nessun risultato trovato per &ldquo;{searchedText}&rdquo;
            </div>
          )}

          <div className="flex flex-col gap-1">
            {searchResults.map((page: PageType, counter: number) => {
              const prevPage = searchResults[counter - 1];
              const groupChanged = !prevPage || prevPage.group !== page.group;
              const isSelected = counter === activeCounter;

              return (
                <Fragment key={page.group + '/' + page.id}>
                  {groupChanged && (
                    <div className="px-3 pt-2 pb-1 font-mono text-[9px] font-bold tracking-[0.22em] text-zinc-500 uppercase">
                      {page.group}
                    </div>
                  )}
                  <a
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors',
                      isSelected
                        ? 'bg-purple-500/20 text-white border border-purple-400/40'
                        : 'text-zinc-300 border border-transparent hover:bg-white/[0.04]'
                    )}
                    onMouseEnter={() => setActiveCounter(counter)}
                    href={page.url}
                  >
                    <div className="flex min-w-0 items-center">
                      {page.icon ? (
                        page.icon
                      ) : (
                        <span className="mr-2.5 rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-cyan-300 uppercase">
                          {page.group}
                        </span>
                      )}
                      <span className="truncate font-medium">{page.title}</span>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  </a>
                </Fragment>
              );
            })}
          </div>
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-white/10 bg-black/40 px-5 py-2.5 font-mono text-[10px] text-zinc-500">
          <span>↑↓ NAVIGA · INVIO APRI · ESC CHIUDI</span>
          <span className="text-cyan-400">SIMON KOLA // SEARCH</span>
        </div>
      </div>
    </div>
  );
}
