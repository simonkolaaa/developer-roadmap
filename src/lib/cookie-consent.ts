export const POLICY_VERSION = '2026-12';
export const CONSENT_STORAGE_KEY = 'dev-roadmaps-consent';
export const CONSENT_UPDATED_EVENT = 'cookie-consent-updated';
export const OPEN_COOKIE_SETTINGS_EVENT = 'open-cookie-settings';

const SIX_MONTHS_MS = 180 * 24 * 60 * 60 * 1000;

export interface CookieConsentState {
  version: string;
  necessary: true;
  embeds: boolean;
  expiresAt: number;
}

export function getConsent(): CookieConsentState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (
      parsed.version !== POLICY_VERSION ||
      typeof parsed.embeds !== 'boolean' ||
      typeof parsed.expiresAt !== 'number' ||
      Date.now() > parsed.expiresAt
    ) {
      return null;
    }
    return {
      version: POLICY_VERSION,
      necessary: true,
      embeds: parsed.embeds,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

export function saveConsent(prefs: { embeds: boolean }): CookieConsentState {
  const next: CookieConsentState = {
    version: POLICY_VERSION,
    necessary: true,
    embeds: Boolean(prefs.embeds),
    expiresAt: Date.now() + SIX_MONTHS_MS,
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(
      new CustomEvent<CookieConsentState>(CONSENT_UPDATED_EVENT, {
        detail: next,
      }),
    );
  }
  return next;
}

export function hasEmbedConsent(): boolean {
  return Boolean(getConsent()?.embeds);
}

export function openCookieSettings(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
  }
}
