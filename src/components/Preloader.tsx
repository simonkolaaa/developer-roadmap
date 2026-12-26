import { useEffect, useState, useCallback, useRef } from 'react';

declare global {
  interface Window {
    __devRoadmapsIntroPlayed?: boolean;
    __devRoadmapsIntroPlaying?: boolean;
    __devRoadmapsIntroDone?: boolean;
  }
}

function isHomePath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean === '/' || clean === '/en';
}

/**
 * 20 visually distinct fonts (Windows + macOS + self-hosted @fontsource)
 * so every rapid tick visibly changes typeface without any external CDN calls.
 */
const CYCLING_FONTS = [
  '"Courier New", monospace',
  '"Georgia", serif',
  '"Impact", sans-serif',
  '"Comic Sans MS", cursive',
  '"Times New Roman", serif',
  '"Trebuchet MS", sans-serif',
  '"Lucida Console", monospace',
  '"Palatino Linotype", "Palatino", serif',
  '"Arial Black", sans-serif',
  '"Space Grotesk", sans-serif',
  '"Verdana", sans-serif',
  '"Consolas", monospace',
  '"Cambria", serif',
  '"Brush Script MT", cursive',
  '"JetBrains Mono", monospace',
  '"Segoe Print", cursive',
  '"Tahoma", sans-serif',
  '"Papyrus", fantasy',
  '"DM Sans", sans-serif',
  '"Orbitron", sans-serif',
];

export const Preloader = () => {
  const [shouldRender, setShouldRender] = useState(false);
  const [phase, setPhase] = useState<'cycling' | 'reveal' | 'exit'>('cycling');
  const [currentFontIndex, setCurrentFontIndex] = useState(0);
  const [cycleComplete, setCycleComplete] = useState(false);
  const introDoneSentRef = useRef(false);

  const finishIntro = useCallback(() => {
    setShouldRender(false);
    if (typeof window !== 'undefined') {
      window.__devRoadmapsIntroPlaying = false;
      window.__devRoadmapsIntroDone = true;
      if (!introDoneSentRef.current) {
        introDoneSentRef.current = true;
        window.dispatchEvent(new CustomEvent('devroadmaps:intro-done'));
      }
    }
  }, []);

  const dismissNow = useCallback(() => {
    document.body.style.overflow = '';
    setPhase('exit');
    window.setTimeout(() => finishIntro(), 600);
  }, [finishIntro]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isHomePath(window.location.pathname)) {
      window.__devRoadmapsIntroPlaying = false;
      return;
    }
    if (window.__devRoadmapsIntroPlayed) {
      window.__devRoadmapsIntroPlaying = false;
      return;
    }

    window.__devRoadmapsIntroPlayed = true;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.__devRoadmapsIntroPlaying = false;
      window.__devRoadmapsIntroDone = true;
      if (!introDoneSentRef.current) {
        introDoneSentRef.current = true;
        window.dispatchEvent(new CustomEvent('devroadmaps:intro-done'));
      }
      return;
    }

    window.__devRoadmapsIntroPlaying = true;
    window.__devRoadmapsIntroDone = false;
    setShouldRender(true);
  }, []);

  // Fast cycling: switch font every 90ms through all 20 distinct typefaces
  useEffect(() => {
    if (!shouldRender || cycleComplete) return;

    const interval = window.setInterval(() => {
      setCurrentFontIndex((prev) => {
        const next = prev + 1;
        if (next >= CYCLING_FONTS.length) {
          setCycleComplete(true);
          window.clearInterval(interval);
          return CYCLING_FONTS.length - 1;
        }
        return next;
      });
    }, 90);

    return () => window.clearInterval(interval);
  }, [shouldRender, cycleComplete]);

  // After cycling ends: brief hold -> reveal -> blur+scale exit -> unmount
  useEffect(() => {
    if (!cycleComplete) return;

    const revealTimer = window.setTimeout(() => {
      setPhase('reveal');
    }, 350);

    const exitTimer = window.setTimeout(() => {
      setPhase('exit');
    }, 950);

    const removeTimer = window.setTimeout(() => {
      document.body.style.overflow = '';
      finishIntro();
    }, 1580);

    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
      document.body.style.overflow = '';
    };
  }, [cycleComplete, finishIntro]);

  useEffect(() => {
    if (!shouldRender) return;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        dismissNow();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [shouldRender, dismissNow]);

  if (!shouldRender) return null;

  const currentFont = CYCLING_FONTS[currentFontIndex];
  const isFinalFont = currentFontIndex === CYCLING_FONTS.length - 1;
  const isExiting = phase === 'exit';

  return (
    <div
      onClick={dismissNow}
      role="presentation"
      className={`fixed inset-0 z-[400] flex items-center justify-center bg-[#020617] select-none transition-all duration-[600ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
        isExiting
          ? 'pointer-events-none scale-[1.08] opacity-0 blur-[10px]'
          : 'cursor-pointer scale-100 opacity-100 blur-0'
      }`}
    >
      {/* Subtle flash on every font tick */}
      <div
        key={currentFontIndex}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-white/[0.025]"
        style={{ animation: 'preloader-flash 95ms ease-out forwards' }}
      />

      {/* Subtle violet/cyan radial atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 30% 25%, rgba(139,92,246,0.12), transparent 45%), radial-gradient(circle at 70% 75%, rgba(34,211,238,0.09), transparent 45%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center justify-center gap-3 px-4">
        <div className="overflow-hidden">
          <span
            className="block text-center text-5xl font-black leading-none tracking-tighter text-white uppercase select-none transition-none sm:text-7xl md:text-8xl lg:text-9xl"
            style={{ fontFamily: currentFont }}
          >
            SIMON
          </span>
        </div>

        <div className="overflow-hidden">
          <span
            className="block text-center text-5xl font-black leading-none tracking-tighter uppercase select-none transition-none sm:text-7xl md:text-8xl lg:text-9xl"
            style={{
              fontFamily: currentFont,
              background: 'linear-gradient(90deg, #8B5CF6, #22D3EE)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            KOLA
          </span>
        </div>

        <div
          className="h-[1px] w-24 origin-center bg-gradient-to-r from-transparent via-white/45 to-transparent transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{
            transform: isFinalFont ? 'scaleX(1)' : 'scaleX(0)',
            opacity: isFinalFont ? 1 : 0,
          }}
        />

        <p
          className="text-center font-mono text-[10px] tracking-[0.5em] text-slate-400 uppercase transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] sm:text-xs"
          style={{
            opacity: isFinalFont ? 1 : 0,
            transform: isFinalFont ? 'translateY(0)' : 'translateY(6px)',
          }}
        >
          Developer Roadmaps
        </p>

        <div
          className="mt-5 h-[2px] w-32 overflow-hidden rounded-full bg-white/10 transition-opacity duration-300"
          style={{ opacity: isFinalFont ? 0 : 1 }}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-75"
            style={{
              width: `${((currentFontIndex + 1) / CYCLING_FONTS.length) * 100}%`,
            }}
          />
        </div>

        <span
          className="mt-1 font-mono text-[9px] tracking-widest text-white/40 uppercase transition-opacity duration-200"
          style={{ opacity: isFinalFont ? 0 : 0.45 }}
        >
          {currentFont.split(',')[0].replace(/"/g, '')}
        </span>
      </div>
    </div>
  );
};
