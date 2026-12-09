import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * 23 font che ciclano rapidamente sul nome prima dell'entrata nel sito.
 * Mix di Google Fonts + web-safe per variazione visiva istantanea.
 */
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
  '"Orbitron", sans-serif', // Font finale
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
    document.body.style.overflow = 'unset';
    setPhase('exit');
    setTimeout(() => setShouldRender(false), 450);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (sessionStorage.getItem('intro_played')) {
        return;
      }
      sessionStorage.setItem('intro_played', 'true');
    } catch {}
    setShouldRender(true);
  }, []);

  // Font cycling: cambia font ogni 120ms attraverso tutti i 23 font
  useEffect(() => {
    if (!shouldRender || cycleComplete) return;

    const interval = setInterval(() => {
      setCurrentFontIndex((prev) => {
        const next = prev + 1;
        if (next >= CYCLING_FONTS.length) {
          setCycleComplete(true);
          clearInterval(interval);
          return CYCLING_FONTS.length - 1;
        }
        return next;
      });
    }, 120);

    return () => clearInterval(interval);
  }, [shouldRender, cycleComplete]);

  // Dopo il cycling, avvia reveal -> exit
  useEffect(() => {
    if (!cycleComplete) return;

    const revealTimer = setTimeout(() => {
      setPhase('reveal');
    }, 550);

    const exitTimer = setTimeout(() => {
      setPhase('exit');
    }, 1250);

    const removeTimer = setTimeout(() => {
      document.body.style.overflow = 'unset';
      setShouldRender(false);
    }, 2000);

    return () => {
      clearTimeout(revealTimer);
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
      document.body.style.overflow = 'unset';
    };
  }, [cycleComplete]);

  // Lock scroll & keyboard skip durante il cycling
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
      document.body.style.overflow = 'unset';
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
            scale: 1.08,
            filter: 'blur(10px)',
            transition: { duration: 0.7, ease: [0.76, 0, 0.24, 1] },
          }}
        >
          {/* Flash visivo al cambio font */}
          <motion.div
            key={currentFontIndex}
            className="pointer-events-none absolute inset-0 bg-white/[0.015]"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
          />

          {/* Contenuto centrato */}
          <div className="flex flex-col items-center justify-center gap-3 px-4">
            {/* SIMON — sempre bianco */}
            <div className="overflow-hidden">
              <div className="text-center">
                <span
                  className="block text-5xl font-black leading-none tracking-tighter text-white uppercase select-none transition-none sm:text-7xl md:text-8xl lg:text-9xl"
                  style={{ fontFamily: currentFont }}
                >
                  SIMON
                </span>
              </div>
            </div>

            {/* KOLA — gradiente blu->viola */}
            <div className="overflow-hidden">
              <div className="text-center">
                <span
                  className="block text-5xl font-black leading-none tracking-tighter uppercase select-none transition-none sm:text-7xl md:text-8xl lg:text-9xl"
                  style={{
                    fontFamily: currentFont,
                    background: 'linear-gradient(90deg, #60a5fa, #a855f7)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}
                >
                  KOLA
                </span>
              </div>
            </div>

            {/* Linea decorativa — appare solo con il font finale */}
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={isFinalFont ? { scaleX: 1, opacity: 1 } : {}}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
              className="h-[1px] w-24 origin-center bg-gradient-to-r from-transparent via-white/40 to-transparent"
            />

            {/* Sottotitolo — appare solo con il font finale */}
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={isFinalFont ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
              className="text-center font-mono text-[10px] tracking-[0.5em] text-slate-500 uppercase sm:text-xs"
            >
              Developer Roadmaps
            </motion.p>

            {/* Indicatore di cycling */}
            <motion.div
              className="mt-6 h-[2px] w-32 overflow-hidden rounded-full bg-white/10"
              animate={isFinalFont ? { opacity: 0, y: -10 } : { opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500"
                style={{
                  width: `${((currentFontIndex + 1) / CYCLING_FONTS.length) * 100}%`,
                }}
                transition={{ duration: 0.08 }}
              />
            </motion.div>

            {/* Font name indicator */}
            <motion.span
              key={currentFont}
              initial={{ opacity: 0 }}
              animate={{ opacity: isFinalFont ? 0 : 0.3 }}
              className="mt-1 font-mono text-[8px] tracking-widest text-white/30 uppercase"
            >
              {currentFont.split(',')[0].replace(/"/g, '')}
            </motion.span>
          </div>

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-purple-900/8 via-transparent to-blue-900/8" />
        </motion.div>
      ) : (
        <motion.div
          key="preloader-exit"
          className="pointer-events-none fixed inset-0 z-[100000] flex items-center justify-center bg-[#020617]"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0, scale: 1.08, filter: 'blur(10px)' }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="flex flex-col items-center justify-center gap-3 px-4">
            <span className="font-orbitron block text-5xl font-black leading-none tracking-tighter text-white uppercase select-none sm:text-7xl md:text-8xl lg:text-9xl">
              SIMON
            </span>
            <span
              className="font-orbitron block text-5xl font-black leading-none tracking-tighter uppercase select-none sm:text-7xl md:text-8xl lg:text-9xl"
              style={{
                background: 'linear-gradient(90deg, #60a5fa, #a855f7)',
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
