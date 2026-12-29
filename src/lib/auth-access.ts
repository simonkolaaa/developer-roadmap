export interface AuthUserSummary {
  id: string;
  email: string;
  displayName: string;
}

export interface RequestAuthDetail {
  mode?: 'signin' | 'signup' | 'profile';
  reason?: string;
  onAuthenticated?: (user: AuthUserSummary) => void | Promise<void>;
}

/**
 * Pure access rule for "Le mie mappe" / "My Maps" and protected quick-create actions.
 * Returns true only when an authenticated user session with a valid id is present.
 */
export function canAccessMyMaps(
  user: AuthUserSummary | null | undefined,
): boolean {
  return Boolean(user && typeof user.id === 'string' && user.id.trim().length > 0);
}

export function getCurrentBrowserAuthUser(): AuthUserSummary | null {
  if (typeof window === 'undefined') return null;
  const w = window as Window & {
    __devRoadmapsAuthUser?: AuthUserSummary | null;
  };
  return canAccessMyMaps(w.__devRoadmapsAuthUser)
    ? w.__devRoadmapsAuthUser!
    : null;
}

export function requestAuthModal(detail: RequestAuthDetail = {}): void {
  if (typeof window === 'undefined') return;
  const w = window as Window & {
    __devRoadmapsPendingAuthOpen?: RequestAuthDetail | null;
  };
  w.__devRoadmapsPendingAuthOpen = detail;
  window.dispatchEvent(
    new CustomEvent('dev-roadmaps:open-auth', {
      detail,
    }),
  );
}
