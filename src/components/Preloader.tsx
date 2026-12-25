import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const CYCLING_FONTS = [
  '"Courier New", monospace',
  '"Georgia", serif',
  '"Impact", sans-serif',
  '"Comic Sans MS", cursive',
  '"Times New Roman", serif',
  '"Trebuchet MS", sans-serif',
  '"Lucida Console", monospace',
  '"Palatino", serif',
  '"Garamond", serif',
  '"Brush Script MT", cursive',
  '"Arial Black", sans-serif',
  '"Copperplate", serif',
  '"Papyrus", fantasy',
  '"Verdana", sans-serif',
  '"Futura", sans-serif',
  '"Didot", serif',
  '"Rockwell", serif',
  '"Monaco", monospace',
  '"Gill Sans", sans-serif',
  '"Baskerville", serif',
  '"Optima", sans-serif',
  '"Franklin Gothic", sans-serif',
  '"Orbitron", sans-serif',
];

export const Preloader = () => {
  const [shouldRender, setShouldRender] = useState(false);
  const [phase, setPhase] = useState<'cycling' | 'reveal' | 'exit'>('cycling');
  const [currentFontIndex, setCurrentFontIndex] = useState(0);
  const [cycleComplete, setCycleComplete] = useState(false);

  const dismissNow = useCallback(() => {
    try {
      sessionStorage.setItem('intro_played', 'true');
    } catch {}
    document.body.style.overflow = '';
    setPhase('exit');
    window.setTimeout(() => setShouldRender(false), 320);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      try {
        sessionStorage.setItem('intro_played', 'true');
      } catch {}
      return;
    }
    try {
      if (sessionStorage.getItem('intro_played')) {
        return;
      }
      sessionStorage.setItem('intro_played', 'true');
    } catch {}
    setShouldRender(true);
  }, []);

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
    }, 105);

    return () => window.clearInterval(interval);
  }, [shouldRender, cycleComplete]);

  useEffect(() => {
    if (!cycleComplete) return;

    const revealTimer = window.setTimeout(() => {
      setPhase('reveal');
    }, 450);

    const exitTimer = window.setTimeout(() => {
      setPhase('exit');
    }, 950);

    const removeTimer = window.setTimeout(() => {
      document.body.style.overflow = '';
      setShouldRender(false);
    }, 1450);

    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
      document.body.style.overflow = '';
    };
  }, [cycleComplete]);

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

  return (
    <AnimatePresence>
      {phase !== 'exit' ? (
        <motion.div
          key="preloader"
          onClick={dismissNow}
          className="fixed inset-0 z-[100000] flex cursor-pointer items-center justify-center bg-[#020617] select-none"
          exit={{
            opacity: 0,
            scale: 1.05,
            transition: { duration: 0.45, ease: [0.76, 0, 0.24, 1] },
          }}
        >
          <div className="flex flex-col items-center justify-center gap-3 px-4">
            <span
              className="block text-5xl font-black leading-none tracking-tighter text-white uppercase select-none sm:text-7xl md:text-8xl lg:text-9xl"
              style={{ fontFamily: currentFont }}
            >
              SIMON
            </span>
            <span
              className="block text-5xl font-black leading-none tracking-tighter uppercase select-none sm:text-7xl md:text-8xl lg:text-9xl"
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

            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={isFinalFont ? { scaleX: 1, opacity: 1 } : {}}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="h-[1px] w-24 origin-center bg-gradient-to-r from-transparent via-white/40 to-transparent"
            />

            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={isFinalFont ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="text-center font-mono text-[10px] tracking-[0.5em] text-slate-400 uppercase sm:text-xs"
            >
              Developer Roadmaps
            </motion.p>

            <div className="mt-5 h-[2px] w-32 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-100"
                style={{
                  width: `${((currentFontIndex + 1) / CYCLING_FONTS.length) * 100}%`,
                }}
              />
            </div>

            <span
              className="mt-1 font-mono text-[9px] tracking-widest text-white/35 uppercase transition-opacity duration-200"
              style={{ opacity: isFinalFont ? 0 : 0.45 }}
            >
              {currentFont.split(',')[0].replace(/"/g, '')}
            </span>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="preloader-exit"
          className="pointer-events-none fixed inset-0 z-[100000] flex items-center justify-center bg-[#020617]"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        >
          <div className="flex flex-col items-center justify-center gap-3 px-4">
            <span className="font-orbitron block text-5xl font-black leading-none tracking-tighter text-white uppercase select-none sm:text-7xl md:text-8xl lg:text-9xl">
              SIMON
            </span>
            <span
              className="font-orbitron block text-5xl font-black leading-none tracking-tighter uppercase select-none sm:text-7xl md:text-8xl lg:text-9xl"
              style={{
                background: 'linear-gradient(90deg, #8B5CF6, #22D3EE)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              KOLA
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
