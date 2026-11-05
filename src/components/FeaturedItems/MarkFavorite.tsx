import { useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import type { ResourceType } from '../../lib/resource-progress';
import { FavoriteIcon } from './FavoriteIcon';
import { useToast } from '../../hooks/use-toast';
import { cn } from '../../lib/classname';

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
    toast.success(
      nextState
        ? `Aggiunto ai preferiti: ${resourceId}`
        : `Rimosso dai preferiti: ${resourceId}`,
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
      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
      onClick={toggleFavoriteHandler}
      tabIndex={-1}
      className={cn(
        'relative z-30 rounded-full p-1 transition-all duration-200 focus:outline-0 cursor-pointer',
        isFavorite ? 'opacity-100 text-amber-400 scale-110' : 'opacity-45 hover:opacity-100',
        className,
      )}
      data-is-favorite={isFavorite}
    >
      <FavoriteIcon isFavorite={isFavorite} />
    </button>
  );
}
