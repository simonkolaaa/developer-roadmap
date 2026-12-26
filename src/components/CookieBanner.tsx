import { useEffect, useState } from 'react';
import { ShieldCheck, Trash2, X } from 'lucide-react';
import { OPEN_COOKIE_SETTINGS_EVENT } from '../lib/cookie-consent';
import { localizePath, type Lang } from '../i18n/ui';

/**
 * GDPR Level 1 (Clean Default): zero profiling cookies, zero analytics,
 * zero third-party embeds. Opens strictly on user demand via footer button
 * ("Gestisci preferenze cookie") for transparency and one-click local data deletion.
 */
export function CookieBanner({ lang = 'it' }: { lang?: Lang }) {
  const isEn = lang === 'en';
  const [open, setOpen] = useState(false);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    const onOpen = () => {
      setCleared(false);
      setOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const clearLocalData = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      // ignore storage errors
    }
    setCleared(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      data-testid="cookie-preferences-dialog"
      aria-label={
        isEn ? 'Privacy & Technical Storage' : 'Privacy e Storage Tecnico'
      }
      className="fixed inset-x-0 bottom-0 z-[300] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5"
    >
      <div className="mx-auto max-w-2xl rounded-2xl border border-white/[0.12] bg-[#0F1120]/95 p-4 text-slate-200 shadow-[0_24px_80px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-space-grotesk text-sm font-bold text-white sm:text-base">
                {isEn
                  ? 'Privacy & Technical Storage'
                  : 'Privacy e Storage Tecnico'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {isEn ? (
                  <>
                    This site uses <strong>zero profiling cookies</strong>, zero
                    analytics trackers, and zero third-party embeds. Only local
                    browser storage is used for roadmap progress, bookmarks, and
                    custom maps. See{' '}
                    <a
                      href={localizePath('/privacy-policy', lang)}
                      className="text-cyan-300 underline-offset-2 hover:underline"
                    >
                      Privacy Policy
                    </a>{' '}
                    and{' '}
                    <a
                      href={localizePath('/cookie-policy', lang)}
                      className="text-cyan-300 underline-offset-2 hover:underline"
                    >
                      Cookie Policy
                    </a>
                    .
                  </>
                ) : (
                  <>
                    Questo sito utilizza <strong>zero cookie di profilazione</strong>,
                    zero tracker analitici e zero embed di terze parti. Usa solo
                    storage tecnico locale nel browser per progressi, segnalibri
                    e mappe salvate. Consulta{' '}
                    <a
                      href={localizePath('/privacy-policy', lang)}
                      className="text-cyan-300 underline-offset-2 hover:underline"
                    >
                      Privacy Policy
                    </a>{' '}
                    e{' '}
                    <a
                      href={localizePath('/cookie-policy', lang)}
                      className="text-cyan-300 underline-offset-2 hover:underline"
                    >
                      Cookie Policy
                    </a>
                    .
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={isEn ? 'Close' : 'Chiudi'}
            className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 text-slate-400 transition-colors hover:border-white/25 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#090A14] p-3.5 text-xs text-slate-300">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-white">
                {isEn
                  ? 'Strictly Necessary Storage'
                  : 'Storage Tecnico Necessario'}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {isEn
                  ? 'Progress tracking, bookmarks, and saved custom maps (stays on your device).'
                  : 'Avanzamento studio, segnalibri e mappe personalizzate (resta solo sul tuo dispositivo).'}
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 uppercase">
              {isEn ? 'Local only' : 'Solo locale'}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={clearLocalData}
            data-testid="clear-local-data-btn"
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>
              {cleared
                ? isEn
                  ? 'Local data cleared'
                  : 'Dati locali cancellati'
                : isEn
                  ? 'Clear all local data'
                  : 'Cancella tutti i dati locali'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="min-h-[44px] cursor-pointer rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
          >
            {isEn ? 'Close' : 'Chiudi'}
          </button>
        </div>
      </div>
    </div>
  );
}
