import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const CYCLING_FONTS = [
  '"JetBrains Mono", monospace',
  '"Georgia", serif',
  '"Impact", sans-serif',
  '"Courier New", monospace',
  '"Space Grotesk", sans-serif',
  '"Didot", serif',
  '"Trebuchet MS", sans-serif',
  '"Orbitron", sans-serif',
];

export const Preloader = () => {
  const [shouldRender, setShouldRender] = useState(false);
  const [phase, setPhase] = useState<'cycling' | 'exit'>('cycling');
  const [currentFontIndex, setCurrentFontIndex] = useState(0);

  const dismissNow = () => {
    try {
      sessionStorage.setItem('intro_played', 'true');
    } catch {}
    document.body.style.overflow = 'unset';
    setPhase('exit');
    setTimeout(() => setShouldRender(false), 450);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (sessionStorage.getItem('intro_played')) {
        return;
      }
      // Set immediately so navigating away never replays the intro
      sessionStorage.setItem('intro_played', 'true');
    } catch {}
    setShouldRender(true);
  }, []);

  useEffect(() => {
    if (!shouldRender) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        dismissNow();
      }
    };
    window.addEventListener('keydown', onKey);

    const interval = setInterval(() => {
      setCurrentFontIndex((prev) => {
        if (prev + 1 >= CYCLING_FONTS.length) {
          clearInterval(interval);
          return CYCLING_FONTS.length - 1;
        }
        return prev + 1;
      });
    }, 95);

    const exitTimer = setTimeout(() => {
      setPhase('exit');
    }, 1050);

    const removeTimer = setTimeout(() => {
      document.body.style.overflow = 'unset';
      setShouldRender(false);
    }, 1550);

    return () => {
      window.removeEventListener('keydown', onKey);
      clearInterval(interval);
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
      document.body.style.overflow = 'unset';
    };
  }, [shouldRender]);

  if (!shouldRender) return null;

  const currentFont = CYCLING_FONTS[currentFontIndex];
  const progress = Math.round(
    ((currentFontIndex + 1) / CYCLING_FONTS.length) * 100
  );

  return (
    <AnimatePresence>
      {phase !== 'exit' && (
        <motion.div
          key="preloader"
          onClick={dismissNow}
          className="fixed inset-0 z-[100000] flex cursor-pointer flex-col items-center justify-center bg-[#030307] px-4 select-none"
          exit={{
            opacity: 0,
            scale: 1.04,
            filter: 'blur(8px)',
            transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
          }}
        >
          <div className="mb-4 font-mono text-[10px] tracking-[0.35em] text-cyan-400 uppercase">
            BOOTING // SIMON KOLA NEXUS [{progress}%]
          </div>

          <div className="flex flex-col items-center justify-center gap-1">
            <span
              className="block text-5xl leading-none font-black tracking-tighter text-white uppercase sm:text-7xl md:text-8xl"
              style={{ fontFamily: currentFont }}
            >
              SIMON
            </span>
            <span
              className="block bg-gradient-to-r from-purple-400 via-cyan-300 to-lime-300 bg-clip-text text-5xl leading-none font-black tracking-tighter text-transparent uppercase sm:text-7xl md:text-8xl"
              style={{ fontFamily: currentFont }}
            >
              KOLA
            </span>
          </div>

          <div className="mt-6 h-[2px] w-40 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-purple-500 via-cyan-400 to-lime-300 transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>

          <button
            type="button"
            onClick={dismissNow}
            className="mt-6 font-mono text-[9px] tracking-[0.25em] text-zinc-500 uppercase hover:text-white"
          >
            [CLICCA O PREMI ESC PER SALTARE]
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
