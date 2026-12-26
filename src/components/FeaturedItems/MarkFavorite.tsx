import { useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import { FavoriteIcon } from './FavoriteIcon';
import { useToast } from '../../hooks/use-toast';
import { cn } from '../../lib/classname';

export type ResourceType = 'roadmap' | 'best-practice';

type MarkFavoriteType = {
  resourceType: ResourceType;
  resourceId: string;
  favorite?: boolean;
  className?: string;
};

export function MarkFavorite({
  resourceId,
  resourceType,
  favorite,
  className,
}: MarkFavoriteType) {
  const localStorageKey = `${resourceType}-${resourceId}-favorite`;
  const toast = useToast();
  const [isFavorite, setIsFavorite] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem(localStorageKey);
    setIsFavorite(favorite ?? stored === '1');
  }, [favorite, localStorageKey]);

  function toggleFavoriteHandler(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();

    const nextState = !isFavorite;
    setIsFavorite(nextState);
    if (nextState) {
      setJustSaved(false);
      window.requestAnimationFrame(() => {
        setJustSaved(true);
        window.setTimeout(() => setJustSaved(false), 420);
      });
    }
    try {
      localStorage.setItem(localStorageKey, nextState ? '1' : '0');
    } catch {}

    window.dispatchEvent(
      new CustomEvent('mark-favorite', {
        detail: {
          resourceId,
          resourceType,
          isFavorite: nextState,
        },
      }),
    );

    window.dispatchEvent(new CustomEvent('refresh-favorites', {}));
    const isEn =
      typeof document !== 'undefined' &&
      document.documentElement.lang.toLowerCase().startsWith('en');
    toast.success(
      nextState
        ? isEn
          ? `Saved to bookmarks: ${resourceId}`
          : `Salvato nei segnalibri: ${resourceId}`
        : isEn
          ? `Removed from bookmarks: ${resourceId}`
          : `Rimosso dai segnalibri: ${resourceId}`,
    );
  }

  useEffect(() => {
    const listener = (e: Event) => {
      const {
        resourceId: id,
        resourceType: type,
        isFavorite: fav,
      } = (e as CustomEvent).detail;
      if (id === resourceId && type === resourceType) {
        setIsFavorite(fav);
        try {
          localStorage.setItem(localStorageKey, fav ? '1' : '0');
        } catch {}
      }
    };

    window.addEventListener('mark-favorite', listener);
    return () => {
      window.removeEventListener('mark-favorite', listener);
    };
  }, [resourceId, resourceType, localStorageKey]);

  return (
    <button
      type="button"
      aria-label={isFavorite ? 'Remove from bookmarks' : 'Add to bookmarks'}
      onClick={toggleFavoriteHandler}
      tabIndex={0}
      className={cn(
        'relative z-30 inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full p-2 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-cyan-400',
        isFavorite ? 'scale-105 text-amber-400 opacity-100' : 'text-zinc-400 opacity-60 hover:opacity-100',
        justSaved && 'animate-confirm-pop',
        className,
      )}
      data-is-favorite={isFavorite}
    >
      <FavoriteIcon isFavorite={isFavorite} />
    </button>
  );
}
