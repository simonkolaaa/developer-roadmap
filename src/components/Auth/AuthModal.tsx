import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from '@supabase/supabase-js';
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { localizePath, t, type Lang } from '../../i18n/ui';
import {
  deleteAccountAndAllData,
  pushLocalStateToCloud,
  readLocalCloudState,
  syncStateOnLogin,
} from '../../lib/cloud-sync';
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabase';

export type AuthModalMode = 'signin' | 'signup' | 'profile';
export type SyncState = 'idle' | 'syncing' | 'synced' | 'error' | 'offline';

export interface OpenAuthDetail {
  mode?: AuthModalMode;
  reason?: string;
  onAuthenticated?: (user: User) => void | Promise<void>;
}

declare global {
  interface Window {
    __devRoadmapsAuthUser?: {
      id: string;
      email: string;
      displayName: string;
    } | null;
  }
}

function getUserDisplayName(user: User | null): string {
  if (!user) return '';
  const meta = user.user_metadata || {};
  const name =
    (typeof meta.display_name === 'string' && meta.display_name.trim()) ||
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    (typeof meta.user_name === 'string' && meta.user_name.trim()) ||
    (user.email ? user.email.split('@')[0] : 'Account');
  return name;
}

function mapSupabaseError(message: string, lang: Lang): string {
  const lower = (message || '').toLowerCase();
  const isEn = lang === 'en';
  if (lower.includes('invalid login credentials')) {
    return isEn
      ? 'Invalid email or password.'
      : 'Email o password non corretti.';
  }
  if (lower.includes('email not confirmed')) {
    return isEn
      ? 'Please confirm your email address from the link we sent before signing in.'
      : 'Conferma prima il tuo indirizzo email dal link ricevuto nella casella di posta.';
  }
  if (lower.includes('user already registered') || lower.includes('already exists')) {
    return isEn
      ? 'An account with this email already exists. Try signing in instead.'
      : 'Esiste già un account registrato con questa email. Prova ad accedere.';
  }
  if (lower.includes('password should be at least')) {
    return isEn
      ? 'Password must be at least 6 characters long.'
      : 'La password deve contenere almeno 6 caratteri.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return isEn
      ? 'Too many attempts. Please wait a minute and try again.'
      : 'Troppi tentativi ravvicinati. Attendi un minuto e riprova.';
  }
  return message || (isEn ? 'Authentication error.' : 'Errore di autenticazione.');
}

function broadcastAuthState(
  user: User | null,
  syncStatus: SyncState,
  lastSyncedAt: string | null,
) {
  if (typeof window === 'undefined') return;
  const slim = user
    ? {
        id: user.id,
        email: user.email || '',
        displayName: getUserDisplayName(user),
      }
    : null;
  window.__devRoadmapsAuthUser = slim;
  window.dispatchEvent(
    new CustomEvent('dev-roadmaps:auth-changed', {
      detail: { user: slim, syncStatus, lastSyncedAt },
    }),
  );
}

export function AuthModal({ lang = 'it' }: { lang?: Lang }) {
  const isEn = lang === 'en';
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<AuthModalMode>('signin');
  const [reason, setReason] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncState>(
    isSupabaseConfigured ? 'idle' : 'offline',
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [localCounts, setLocalCounts] = useState({
    roadmaps: 0,
    bookmarks: 0,
    customMaps: 0,
  });

  // Form fields
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [oauthProvider, setOauthProvider] = useState<'google' | 'github' | null>(
    null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // GDPR delete confirmation
  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const pendingCallbackRef = useRef<((u: User) => void | Promise<void>) | null>(
    null,
  );
  const syncTimerRef = useRef<number | null>(null);
  const syncedUserIdRef = useRef<string | null>(null);
  const userRef = useRef<User | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const refreshLocalCounts = useCallback(() => {
    const snap = readLocalCloudState();
    setLocalCounts({
      roadmaps: Object.keys(snap.progress).length,
      bookmarks: snap.bookmarks.length,
      customMaps: snap.custom_maps.length,
    });
  }, []);

  const runLoginSync = useCallback(
    async (signedUser: User) => {
      setSyncStatus('syncing');
      broadcastAuthState(signedUser, 'syncing', lastSyncedAt);
      const { error } = await syncStateOnLogin(signedUser.id);
      const now = new Date().toISOString();
      if (error) {
        setSyncStatus('error');
        broadcastAuthState(signedUser, 'error', lastSyncedAt);
      } else {
        setSyncStatus('synced');
        setLastSyncedAt(now);
        broadcastAuthState(signedUser, 'synced', now);
      }
      refreshLocalCounts();
    },
    [lastSyncedAt, refreshLocalCounts],
  );

  // Initialize Supabase auth session & listener cleanly (silent fallback if unconfigured)
  useEffect(() => {
    setHydrated(true);
    refreshLocalCounts();

    const client = getSupabaseClient();
    if (!client) {
      broadcastAuthState(null, 'offline', null);
      return;
    }

    let mounted = true;

    client.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const currentUser = data.session?.user ?? null;
        setUser(currentUser);
        if (currentUser) {
          broadcastAuthState(currentUser, 'syncing', null);
          if (syncedUserIdRef.current !== currentUser.id) {
            syncedUserIdRef.current = currentUser.id;
            runLoginSync(currentUser);
          }
        } else {
          broadcastAuthState(null, 'idle', null);
        }
      })
      .catch(() => {
        if (mounted) broadcastAuthState(null, 'offline', null);
      });

    const { data: authSub } = client.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        const nextUser = session?.user ?? null;
        setUser(nextUser);

        if (nextUser) {
          if (event === 'SIGNED_IN' || syncedUserIdRef.current !== nextUser.id) {
            syncedUserIdRef.current = nextUser.id;
            await runLoginSync(nextUser);
            if (pendingCallbackRef.current) {
              const cb = pendingCallbackRef.current;
              pendingCallbackRef.current = null;
              await cb(nextUser);
            }
          }
        } else {
          syncedUserIdRef.current = null;
          setSyncStatus('idle');
          setLastSyncedAt(null);
          broadcastAuthState(null, 'idle', null);
        }
      },
    );

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, [refreshLocalCounts, runLoginSync]);

  // Listen for open-auth requests from Navbar or RoadmapGenerator (including early pre-hydration clicks)
  useEffect(() => {
    const openWithDetail = (detail: OpenAuthDetail = {}) => {
      refreshLocalCounts();
      setErrorMsg(null);
      setSuccessMsg(null);
      setConfirmDeleteStep(false);
      setReason(detail.reason || null);
      pendingCallbackRef.current = detail.onAuthenticated || null;

      if (userRef.current) {
        setMode('profile');
      } else {
        setMode(detail.mode === 'signup' ? 'signup' : 'signin');
      }
      setIsOpen(true);
    };

    const onOpen = (e: Event) => {
      const win = window as Window & { __devRoadmapsPendingAuthOpen?: OpenAuthDetail | null };
      win.__devRoadmapsPendingAuthOpen = null;
      openWithDetail((e as CustomEvent<OpenAuthDetail>).detail || {});
    };

    window.addEventListener('dev-roadmaps:open-auth', onOpen);

    const win = window as Window & { __devRoadmapsPendingAuthOpen?: OpenAuthDetail | null };
    if (win.__devRoadmapsPendingAuthOpen) {
      const queued = win.__devRoadmapsPendingAuthOpen;
      win.__devRoadmapsPendingAuthOpen = null;
      openWithDetail(queued);
    }

    return () => window.removeEventListener('dev-roadmaps:open-auth', onOpen);
  }, [refreshLocalCounts]);

  // Debounced background cloud push whenever local state changes for authenticated users
  useEffect(() => {
    const schedulePush = () => {
      refreshLocalCounts();
      const activeUser = userRef.current;
      if (!activeUser || !isSupabaseConfigured) return;

      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
      syncTimerRef.current = window.setTimeout(async () => {
        setSyncStatus('syncing');
        const res = await pushLocalStateToCloud(activeUser.id);
        const now = new Date().toISOString();
        if (res.ok) {
          setSyncStatus('synced');
          setLastSyncedAt(now);
          broadcastAuthState(activeUser, 'synced', now);
        } else {
          setSyncStatus('error');
          broadcastAuthState(activeUser, 'error', lastSyncedAt);
        }
      }, 900);
    };

    window.addEventListener('dev-roadmaps-progress-updated', schedulePush);
    window.addEventListener('dev-roadmaps-custom-updated', schedulePush);
    window.addEventListener('mark-favorite', schedulePush);
    return () => {
      window.removeEventListener('dev-roadmaps-progress-updated', schedulePush);
      window.removeEventListener('dev-roadmaps-custom-updated', schedulePush);
      window.removeEventListener('mark-favorite', schedulePush);
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [lastSyncedAt, refreshLocalCounts]);

  // Escape key & scroll lock while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        pendingCallbackRef.current = null;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  const closeModal = () => {
    setIsOpen(false);
    setConfirmDeleteStep(false);
    setShowPassword(false);
    setErrorMsg(null);
    setSuccessMsg(null);
    pendingCallbackRef.current = null;
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg(
        isEn
          ? 'Please enter both email and password.'
          : 'Inserisci email e password.',
      );
      return;
    }

    if (mode === 'signup') {
      if (password.length < 6) {
        setErrorMsg(
          isEn
            ? 'Password must be at least 6 characters.'
            : 'La password deve avere almeno 6 caratteri.',
        );
        return;
      }
      if (!privacyAccepted) {
        setErrorMsg(
          isEn
            ? 'Please accept the Privacy Policy to create an account.'
            : 'Accetta la Privacy Policy per creare un account.',
        );
        return;
      }
    }

    const client = getSupabaseClient();
    if (!client) {
      setErrorMsg(
        isEn
          ? 'Cloud sync is currently unavailable in this local environment. All roadmaps and local saves continue working normally.'
          : 'La sincronizzazione Cloud non è configurata in questo ambiente locale. Tutte le roadmap e i salvataggi locali restano pienamente attivi.',
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const { data, error } = await client.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMsg(mapSupabaseError(error.message, lang));
          return;
        }
        if (data.user) {
          setUser(data.user);
          syncedUserIdRef.current = data.user.id;
          await runLoginSync(data.user);
          if (pendingCallbackRef.current) {
            const cb = pendingCallbackRef.current;
            pendingCallbackRef.current = null;
            await cb(data.user);
          }
          setPassword('');
          setIsOpen(false);
        }
      } else {
        const cleanName = displayName.trim() || trimmedEmail.split('@')[0];
        const redirectUrl = `${window.location.origin}${window.location.pathname}`;
        const { data, error } = await client.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              display_name: cleanName,
              full_name: cleanName,
            },
          },
        });
        if (error) {
          setErrorMsg(mapSupabaseError(error.message, lang));
          return;
        }
        if (data.session?.user) {
          setUser(data.session.user);
          syncedUserIdRef.current = data.session.user.id;
          await runLoginSync(data.session.user);
          if (pendingCallbackRef.current) {
            const cb = pendingCallbackRef.current;
            pendingCallbackRef.current = null;
            await cb(data.session.user);
          }
          setPassword('');
          setIsOpen(false);
        } else {
          setSuccessMsg(
            isEn
              ? 'Account created! Check your inbox to confirm your email and activate Cloud Sync.'
              : 'Account creato! Controlla la tua email per confermare l’indirizzo e attivare il Cloud Sync.',
          );
          setPassword('');
        }
      }
    } catch (err: any) {
      setErrorMsg(mapSupabaseError(err?.message || '', lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuthLogin = async (provider: 'google' | 'github') => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const client = getSupabaseClient();
    if (!client) {
      setErrorMsg(t(lang, 'auth.localModeNotice'));
      return;
    }
    setOauthProvider(provider);
    try {
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}${window.location.pathname}`,
        },
      });
      if (error) {
        setErrorMsg(mapSupabaseError(error.message, lang));
        setOauthProvider(null);
      }
    } catch (err: any) {
      setErrorMsg(mapSupabaseError(err?.message || '', lang));
      setOauthProvider(null);
    }
  };

  const handleSignOut = async () => {
    const client = getSupabaseClient();
    setSubmitting(true);
    try {
      if (client) {
        await client.auth.signOut();
      }
      setUser(null);
      syncedUserIdRef.current = null;
      setSyncStatus('idle');
      setLastSyncedAt(null);
      broadcastAuthState(null, 'idle', null);
      closeModal();
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSync = async () => {
    if (!user) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    await runLoginSync(user);
    setSuccessMsg(
      isEn ? 'Cloud state synchronized.' : 'Stato sincronizzato con il Cloud.',
    );
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    setErrorMsg(null);
    try {
      const res = await deleteAccountAndAllData();
      if (!res.ok) {
        setErrorMsg(
          res.error ||
            (isEn
              ? 'Could not delete account. Please try again.'
              : 'Impossibile eliminare l’account. Riprova tra poco.'),
        );
        return;
      }
      setUser(null);
      syncedUserIdRef.current = null;
      setSyncStatus('idle');
      setLastSyncedAt(null);
      refreshLocalCounts();
      broadcastAuthState(null, 'idle', null);
      closeModal();
    } finally {
      setDeletingAccount(false);
    }
  };

  if (!hydrated || !isOpen || typeof document === 'undefined') {
    return null;
  }

  const activeName = getUserDisplayName(user);
  const avatarInitial = (activeName || 'S').charAt(0).toUpperCase();

  return createPortal(
    <div
      data-testid="auth-modal-backdrop"
      className="fixed inset-0 z-[220] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          user
            ? t(lang, 'auth.profileTitle')
            : mode === 'signup'
              ? t(lang, 'auth.signUp')
              : t(lang, 'auth.signIn')
        }
        data-testid="auth-modal"
        className="relative flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0B0D18] text-slate-100 shadow-[0_32px_90px_rgba(0,0,0,0.88)]"
      >
        <div
          aria-hidden="true"
          className="h-1 w-full shrink-0 bg-gradient-to-r from-violet-500 via-cyan-400 to-violet-500"
        />

        <div className="max-h-[88dvh] overflow-y-auto p-4 sm:p-5">
          {/* Header */}
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-space-grotesk text-lg font-bold tracking-tight text-white sm:text-xl">
              {user
                ? t(lang, 'auth.profileTitle')
                : mode === 'signup'
                  ? t(lang, 'auth.createAccountTitle')
                  : t(lang, 'auth.signInTitle')}
            </h2>

            <button
              type="button"
              onClick={closeModal}
              data-testid="auth-modal-close"
              aria-label={isEn ? 'Close' : 'Chiudi'}
              className="inline-flex min-h-[38px] min-w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {user ? (
            /* ── PROFILE & CLOUD SYNC VIEW ── */
            <div className="space-y-4">
              <div className="flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 font-space-grotesk text-lg font-bold text-white shadow-lg">
                  {avatarInitial}
                </div>
                <div className="min-w-0">
                  <div className="truncate font-space-grotesk text-base font-bold text-white">
                    {activeName}
                  </div>
                  <div className="truncate font-mono text-xs text-slate-400">
                    {user.email}
                  </div>
                </div>
              </div>

              {/* Sync status card */}
              <div className="rounded-2xl border border-cyan-400/20 bg-cyan-500/[0.05] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-cyan-200">
                    {syncStatus === 'syncing' ? (
                      <Loader2 className="h-4 w-4 animate-spin text-cyan-300" />
                    ) : syncStatus === 'error' ? (
                      <CloudOff className="h-4 w-4 text-amber-300" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    )}
                    <span>
                      {syncStatus === 'syncing'
                        ? t(lang, 'auth.syncing')
                        : syncStatus === 'error'
                          ? t(lang, 'auth.syncError')
                          : t(lang, 'auth.syncedEu')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleManualSync}
                    disabled={syncStatus === 'syncing'}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.05] px-2.5 font-mono text-[10px] font-semibold text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-white disabled:opacity-50"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>{t(lang, 'auth.syncNow')}</span>
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono text-[10px]">
                  <div className="rounded-xl border border-white/[0.07] bg-[#090A14]/70 p-2">
                    <div className="text-sm font-bold text-white tabular-nums">
                      {localCounts.roadmaps}
                    </div>
                    <div className="text-slate-400">
                      {isEn ? 'Progress' : 'Progressi'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-[#090A14]/70 p-2">
                    <div className="text-sm font-bold text-white tabular-nums">
                      {localCounts.bookmarks}
                    </div>
                    <div className="text-slate-400">
                      {isEn ? 'Bookmarks' : 'Segnalibri'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-[#090A14]/70 p-2">
                    <div className="text-sm font-bold text-white tabular-nums">
                      {localCounts.customMaps}
                    </div>
                    <div className="text-slate-400">
                      {isEn ? 'AI Maps' : 'Mappe AI'}
                    </div>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {errorMsg}
                </div>
              )}
              {successMsg && (
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  {successMsg}
                </div>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                disabled={submitting}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/[0.1] hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>{t(lang, 'auth.signOut')}</span>
              </button>

              {/* GDPR Delete Account Zone */}
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/[0.06] p-4">
                <div className="mb-2 flex items-center gap-2 font-mono text-[10px] font-bold tracking-wider text-rose-300 uppercase">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>{isEn ? 'GDPR · Account Deletion' : 'GDPR · Eliminazione Account'}</span>
                </div>

                {!confirmDeleteStep ? (
                  <button
                    type="button"
                    data-testid="auth-delete-start-btn"
                    onClick={() => setConfirmDeleteStep(true)}
                    className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-500/45 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/25 hover:text-white"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>{t(lang, 'auth.deleteAccount')}</span>
                  </button>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-rose-100/90">
                      {t(lang, 'auth.deleteConfirmText')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteStep(false)}
                        disabled={deletingAccount}
                        className="flex min-h-[42px] flex-1 cursor-pointer items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.05] px-3 text-xs font-semibold text-slate-200 hover:bg-white/10"
                      >
                        {isEn ? 'Cancel' : 'Annulla'}
                      </button>
                      <button
                        type="button"
                        data-testid="auth-delete-confirm-btn"
                        onClick={handleDeleteAccount}
                        disabled={deletingAccount}
                        className="flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-bold text-white transition-colors hover:bg-rose-500 disabled:opacity-60"
                      >
                        {deletingAccount && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        <span>{t(lang, 'auth.deleteConfirmBtn')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ── GUEST SIGN IN / SIGN UP VIEW ── */
            <div>
              {reason && (
                <div className="mb-2.5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs leading-snug text-cyan-100">
                  {reason}
                </div>
              )}

              <p className="mb-2.5 text-xs leading-snug text-slate-400">
                {t(lang, 'auth.optionalHint')}
              </p>

              {!isSupabaseConfigured && (
                <div
                  data-testid="auth-local-fallback-notice"
                  className="mb-2.5 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] leading-snug text-amber-200"
                >
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>{t(lang, 'auth.localModeNotice')}</span>
                </div>
              )}

              {/* Mode Switcher Tabs */}
              <div className="mb-3 grid grid-cols-2 rounded-xl border border-white/[0.08] bg-[#090A14] p-1">
                <button
                  type="button"
                  data-testid="auth-tab-signin"
                  onClick={() => {
                    setMode('signin');
                    setShowPassword(false);
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`min-h-[36px] cursor-pointer rounded-lg text-xs font-semibold transition-colors ${
                    mode === 'signin'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t(lang, 'auth.signIn')}
                </button>
                <button
                  type="button"
                  data-testid="auth-tab-signup"
                  onClick={() => {
                    setMode('signup');
                    setShowPassword(false);
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`min-h-[36px] cursor-pointer rounded-lg text-xs font-semibold transition-colors ${
                    mode === 'signup'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t(lang, 'auth.signUp')}
                </button>
              </div>

              {/* Compact OAuth Providers (Google & GitHub) */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="auth-oauth-google"
                  disabled={!isSupabaseConfigured || submitting || oauthProvider !== null}
                  onClick={() => handleOAuthLogin('google')}
                  className="flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-cyan-400/45 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {oauthProvider === 'google' ? (
                    <Loader2 className="h-4 w-4 animate-spin text-cyan-300" />
                  ) : (
                    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96z"
                      />
                    </svg>
                  )}
                  <span>Google</span>
                </button>

                <button
                  type="button"
                  data-testid="auth-oauth-github"
                  disabled={!isSupabaseConfigured || submitting || oauthProvider !== null}
                  onClick={() => handleOAuthLogin('github')}
                  className="flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-violet-400/45 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {oauthProvider === 'github' ? (
                    <Loader2 className="h-4 w-4 animate-spin text-violet-300" />
                  ) : (
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.2 11.39.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5.99.11-.78.42-1.3.76-1.6-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.22.7.82.58A12 12 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                    </svg>
                  )}
                  <span>GitHub</span>
                </button>
              </div>

              {/* Subtle Divider */}
              <div className="my-2.5 flex items-center gap-3">
                <span className="h-px flex-1 bg-white/[0.08]" />
                <span className="font-mono text-[10px] tracking-wider text-slate-500 uppercase">
                  {t(lang, 'auth.orWithEmail')}
                </span>
                <span className="h-px flex-1 bg-white/[0.08]" />
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-2.5" noValidate>
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-display-name"
                      className="mb-1 block font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase"
                    >
                      {t(lang, 'auth.displayName')}
                    </label>
                    <div className="relative">
                      <UserIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <input
                        id="auth-display-name"
                        type="text"
                        autoComplete="name"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={isEn ? 'e.g. Alex Rossi' : 'es. Mario Rossi'}
                        className="min-h-[40px] w-full rounded-xl border border-white/[0.12] bg-[#090A14] py-1.5 pr-3.5 pl-10 text-base text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1 block font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase"
                  >
                    {t(lang, 'auth.email')}
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      id="auth-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="min-h-[40px] w-full rounded-xl border border-white/[0.12] bg-[#090A14] py-1.5 pr-3.5 pl-10 text-base text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1 block font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase"
                  >
                    {t(lang, 'auth.password')}
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        mode === 'signup' ? 'new-password' : 'current-password'
                      }
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="min-h-[40px] w-full rounded-xl border border-white/[0.12] bg-[#090A14] py-1.5 pr-11 pl-10 text-base text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      data-testid="auth-toggle-password"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-pressed={showPassword}
                      aria-label={
                        showPassword
                          ? isEn
                            ? 'Hide password'
                            : 'Nascondi password'
                          : isEn
                            ? 'Show password'
                            : 'Mostra password'
                      }
                      className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {mode === 'signup' && (
                  <label className="flex cursor-pointer items-start gap-2 text-xs leading-snug text-slate-300">
                    <input
                      type="checkbox"
                      autoComplete="off"
                      checked={privacyAccepted}
                      onChange={(e) => setPrivacyAccepted(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/25 bg-[#090A14] accent-violet-500"
                    />
                    <span>
                      {isEn ? 'I accept the ' : 'Ho letto la '}
                      <a
                        href={localizePath('/privacy-policy', lang)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
                      >
                        {t(lang, 'legal.privacy')}
                      </a>
                      {isEn
                        ? ' for optional EU Cloud Sync.'
                        : ' sul Cloud Sync UE opzionale.'}
                    </span>
                  </label>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-2 text-xs leading-snug text-rose-200"
                  >
                    {errorMsg}
                  </div>
                )}

                {successMsg && (
                  <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-2 text-xs leading-snug text-emerald-200">
                    {successMsg}
                  </div>
                )}

                <button
                  type="submit"
                  data-testid="auth-submit-btn"
                  disabled={submitting || oauthProvider !== null || !isSupabaseConfigured}
                  title={
                    !isSupabaseConfigured
                      ? t(lang, 'auth.localModeNotice')
                      : undefined
                  }
                  className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {!isSupabaseConfigured
                      ? isEn
                        ? 'Cloud Sync unavailable locally'
                        : 'Cloud Sync non attivo in locale'
                      : mode === 'signup'
                        ? t(lang, 'auth.createAccountBtn')
                        : t(lang, 'auth.signIn')}
                  </span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
