import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function CinematicRuntime() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (prefersReduced) return;

    let lenis: Lenis | null = null;
    let tickCallback: ((time: number) => void) | null = null;

    const init = () => {
      cleanup();

      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.4,
      });

      lenis.on('scroll', ScrollTrigger.update);

      tickCallback = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickCallback);
      gsap.ticker.lagSmoothing(0);

      // Subtle staggered reveal on section containers owned by Astro (never mutate React islands before hydration)
      const targets = gsap.utils.toArray<HTMLElement>('main section, section.relative');
      targets.forEach((el) => {
        if (el.closest('astro-island') || el.dataset.cinematicBound) return;
        el.dataset.cinematicBound = '1';
        gsap.fromTo(
          el,
          { opacity: 0.92, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          },
        );
      });
    };

    const cleanup = () => {
      if (tickCallback) {
        gsap.ticker.remove(tickCallback);
        tickCallback = null;
      }
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
      ScrollTrigger.getAll().forEach((st) => st.kill());
    };

    init();
    document.addEventListener('astro:page-load', init);
    document.addEventListener('astro:before-swap', cleanup);

    return () => {
      document.removeEventListener('astro:page-load', init);
      document.removeEventListener('astro:before-swap', cleanup);
      cleanup();
    };
  }, []);

  return null;
}
