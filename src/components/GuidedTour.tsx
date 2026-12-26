import { useCallback, useEffect, useRef, useState } from 'react';
import type { DriveStep, Driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { Compass, X } from 'lucide-react';
import { t, type Lang } from '../i18n/ui';

declare global {
  interface Window {
    __devRoadmapsTourPlayed?: boolean;
  }
}

type TourKind = 'home' | 'map';

const HOME_MUTED_KEY = 'dev-roadmaps-tour:home-muted';
const MAP_SEEN_KEY = 'dev-roadmaps-tour:map';

function isElementVisible(selector: string): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return null;
  }
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return el;
}

function firstVisible(selectors: string[]): HTMLElement | null {
  for (const sel of selectors) {
    const found = isElementVisible(sel);
    if (found) return found;
  }
  return null;
}

function isHomePath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean === '/' || clean === '/en';
}

function detectContext(): { kind: TourKind; isHome: boolean; isMap: boolean } {
  const isMap = Boolean(document.querySelector('[data-testid="roadmap-view-switch"]'));
  const isHome = !isMap && isHomePath(window.location.pathname);
  return { kind: isMap ? 'map' : 'home', isHome, isMap };
}

function buildSteps(kind: TourKind, lang: Lang): DriveStep[] {
  const steps: DriveStep[] = [];
  const rawSteps: Array<{
    selectors: string[];
    title: string;
    description: string;
    side?: 'top' | 'bottom' | 'left' | 'right';
    topForSelectors?: string[];
  }> =
    kind === 'map'
      ? [
          {
            selectors: ['[data-testid="roadmap-stage-bar"]', '[data-testid="roadmap-view-switch"]'],
            title: t(lang, 'tour.map.1.title'),
            description: t(lang, 'tour.map.1.desc'),
            side: 'bottom',
          },
          {
            selectors: ['[data-testid^="roadmap-node-"]', '[data-testid^="roadmap-list-node-"]'],
            title: t(lang, 'tour.map.2.title'),
            description: t(lang, 'tour.map.2.desc'),
            side: 'bottom',
          },
          {
            selectors: ['[data-testid="roadmap-view-switch"]'],
            title: t(lang, 'tour.map.3.title'),
            description: t(lang, 'tour.map.3.desc'),
            side: 'bottom',
          },
        ]
      : [
          {
            selectors: ['#hero-explore-btn', '#nav-link-roadmaps', '#nav-mobile-toggle'],
            title: t(lang, 'tour.home.1.title'),
            description: t(lang, 'tour.home.1.desc'),
            side: 'bottom',
            topForSelectors: ['#hero-explore-btn'],
          },
          {
            selectors: ['#nav-search-btn'],
            title: t(lang, 'tour.home.2.title'),
            description: t(lang, 'tour.home.2.desc'),
            side: 'bottom',
          },
          {
            selectors: ['#hero-ai-btn', '#nav-ai-btn', '#home-studio-cta', '#nav-mobile-toggle'],
            title: t(lang, 'tour.home.3.title'),
            description: t(lang, 'tour.home.3.desc'),
            side: 'bottom',
            topForSelectors: ['#hero-ai-btn'],
          },
          {
            selectors: ['#nav-link-my-roadmap', '#nav-mobile-toggle'],
            title: t(lang, 'tour.home.4.title'),
            description: t(lang, 'tour.home.4.desc'),
            side: 'bottom',
          },
        ];

  if (kind === 'home') {
    steps.push({
      popover: {
        title: t(lang, 'tour.welcome.title'),
        description: t(lang, 'tour.welcome.desc'),
        showButtons: ['next', 'close'],
        nextBtnText: t(lang, 'tour.welcome.start'),
      },
    });
  }

  const seen = new Set<HTMLElement>();
  for (const s of rawSteps) {
    const el = firstVisible(s.selectors);
    if (!el || seen.has(el)) continue;
    seen.add(el);
    const shouldPlaceTop = Boolean(
      s.topForSelectors?.some((sel) => el.matches(sel)),
    );
    steps.push({
      element: el,
      popover: {
        title: s.title,
        description: s.description,
        side: shouldPlaceTop ? 'top' : (s.side ?? 'bottom'),
        align: 'center',
      },
    });
  }
  return steps;
}

export function GuidedTour({ lang = 'it' }: { lang?: Lang }) {
  const driverRef = useRef<Driver | null>(null);
  const promptTimerRef = useRef<number | null>(null);
  const autoLaunchTimerRef = useRef<number | null>(null);
  const [promptKind, setPromptKind] = useState<TourKind | null>(null);

  const clearPromptTimer = useCallback(() => {
    if (promptTimerRef.current) {
      window.clearTimeout(promptTimerRef.current);
      promptTimerRef.current = null;
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    clearPromptTimer();
    if (autoLaunchTimerRef.current) {
      window.clearTimeout(autoLaunchTimerRef.current);
      autoLaunchTimerRef.current = null;
    }
  }, [clearPromptTimer]);

  const destroyTour = useCallback(() => {
    if (driverRef.current) {
      try {
        driverRef.current.destroy();
      } catch {}
      driverRef.current = null;
    }
  }, []);

  const isHomeMuted = useCallback((): boolean => {
    try {
      return localStorage.getItem(HOME_MUTED_KEY) === '1';
    } catch {
      return false;
    }
  }, []);

  const muteHomePermanently = useCallback(() => {
    try {
      localStorage.setItem(HOME_MUTED_KEY, '1');
    } catch {}
    if (typeof window !== 'undefined') {
      window.__devRoadmapsTourPlayed = true;
    }
  }, []);

  const hasSeenMap = useCallback((): boolean => {
    try {
      return localStorage.getItem(MAP_SEEN_KEY) === '1';
    } catch {
      return false;
    }
  }, []);

  const markMapSeen = useCallback(() => {
    try {
      localStorage.setItem(MAP_SEEN_KEY, '1');
    } catch {}
  }, []);

  const startTour = useCallback(
    async (explicitKind?: TourKind) => {
      clearAllTimers();
      setPromptKind(null);
      destroyTour();

      const ctx = detectContext();
      const kind = explicitKind ?? ctx.kind;
      const activeLang: Lang = document.documentElement.lang
        .toLowerCase()
        .startsWith('en')
        ? 'en'
        : lang;

      const steps = buildSteps(kind, activeLang);
      if (steps.length === 0) return;

      if (kind === 'home') {
        window.__devRoadmapsTourPlayed = true;
      }

      const { driver } = await import('driver.js');
      const instance = driver({
        showProgress: true,
        allowClose: true,
        allowKeyboardControl: true,
        animate: true,
        duration: 240,
        overlayOpacity: 0.62,
        stagePadding: 8,
        stageRadius: 14,
        popoverClass: 'dev-roadmaps-tour-popover',
        nextBtnText: t(activeLang, 'tour.next'),
        prevBtnText: t(activeLang, 'tour.prev'),
        doneBtnText: t(activeLang, 'tour.done'),
        progressText: '{{current}} / {{total}}',
        onPopoverRender: (popover, { state }) => {
          if (kind !== 'home' || state.activeIndex !== 0) return;
          if (popover.wrapper.querySelector('[data-testid="tour-dont-show-again"]')) {
            return;
          }
          const muteBtn = document.createElement('button');
          muteBtn.type = 'button';
          muteBtn.className = 'dev-tour-mute-btn';
          muteBtn.setAttribute('data-testid', 'tour-dont-show-again');
          muteBtn.textContent = t(activeLang, 'tour.dontShowAgain');
          muteBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            muteHomePermanently();
            instance.destroy();
          });
          popover.wrapper.insertBefore(muteBtn, popover.footer);
        },
        onDestroyed: () => {
          if (kind === 'map') {
            markMapSeen();
          } else {
            window.__devRoadmapsTourPlayed = true;
          }
          if (driverRef.current === instance) {
            driverRef.current = null;
          }
        },
        steps,
      });

      driverRef.current = instance;
      instance.drive();
    },
    [clearAllTimers, destroyTour, lang, markMapSeen, muteHomePermanently],
  );

  useEffect(() => {
    const canAutoLaunchHome = () =>
      !window.__devRoadmapsTourPlayed && !isHomeMuted() && !driverRef.current;

    const scheduleAutoHome = () => {
      if (!canAutoLaunchHome()) return;
      clearAllTimers();
      setPromptKind(null);
      autoLaunchTimerRef.current = window.setTimeout(() => {
        autoLaunchTimerRef.current = null;
        if (canAutoLaunchHome() && !window.__devRoadmapsIntroPlaying) {
          void startTour('home');
        }
      }, 220);
    };

    const schedulePromptOrAuto = () => {
      clearPromptTimer();
      setPromptKind(null);
      if (autoLaunchTimerRef.current !== null || driverRef.current !== null) {
        return;
      }

      const { isHome, isMap } = detectContext();
      if (isHome) {
        if (!canAutoLaunchHome()) return;
        // Never overlap while intro is actively playing
        if (window.__devRoadmapsIntroPlaying) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (window.__devRoadmapsIntroDone || reduced) {
          scheduleAutoHome();
        }
        return;
      }

      if (isMap && !hasSeenMap()) {
        promptTimerRef.current = window.setTimeout(() => {
          promptTimerRef.current = null;
          if (!hasSeenMap() && !driverRef.current) {
            setPromptKind('map');
          }
        }, 1400);
      }
    };

    const onIntroDone = () => {
      const { isHome } = detectContext();
      if (!isHome) return;
      scheduleAutoHome();
    };

    const onManualStart = () => {
      void startTour();
    };

    const onBeforeSwap = () => {
      clearAllTimers();
      setPromptKind(null);
      destroyTour();
    };

    schedulePromptOrAuto();
    document.addEventListener('astro:page-load', schedulePromptOrAuto);
    document.addEventListener('astro:before-swap', onBeforeSwap);
    window.addEventListener('devroadmaps:intro-done', onIntroDone);
    window.addEventListener('dev-roadmaps:start-tour', onManualStart);

    return () => {
      clearAllTimers();
      destroyTour();
      document.removeEventListener('astro:page-load', schedulePromptOrAuto);
      document.removeEventListener('astro:before-swap', onBeforeSwap);
      window.removeEventListener('devroadmaps:intro-done', onIntroDone);
      window.removeEventListener('dev-roadmaps:start-tour', onManualStart);
    };
  }, [clearAllTimers, clearPromptTimer, destroyTour, hasSeenMap, isHomeMuted, startTour]);

  if (!promptKind) return null;

  const activeLang: Lang =
    typeof document !== 'undefined' &&
    document.documentElement.lang.toLowerCase().startsWith('en')
      ? 'en'
      : lang;

  return (
    <div
      data-testid="tour-prompt-pill"
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-[320] flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-violet-400/35 bg-[#0F1120]/95 py-1.5 pr-1.5 pl-3.5 text-xs text-slate-100 shadow-[0_16px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:right-5 sm:bottom-5"
    >
      <Compass className="h-3.5 w-3.5 shrink-0 text-cyan-400" aria-hidden="true" />
      <span className="truncate font-medium">
        {t(activeLang, 'tour.pillMap')}
      </span>
      <button
        type="button"
        data-testid="tour-pill-start"
        onClick={() => void startTour('map')}
        className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center rounded-full bg-violet-600 px-3 text-[11px] font-semibold text-white transition-colors hover:bg-violet-500"
      >
        {t(activeLang, 'tour.start')}
      </button>
      <button
        type="button"
        data-testid="tour-pill-dismiss"
        onClick={() => {
          markMapSeen();
          setPromptKind(null);
        }}
        aria-label={t(activeLang, 'tour.dismiss')}
        className="inline-flex min-h-[34px] min-w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
