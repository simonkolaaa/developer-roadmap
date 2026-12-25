import { useEffect, useState } from 'react';
import { ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  CONSENT_UPDATED_EVENT,
  OPEN_COOKIE_SETTINGS_EVENT,
  getConsent,
  saveConsent,
} from '../lib/cookie-consent';
import { localizePath, type Lang } from '../i18n/ui';

export function CookieBanner({ lang = 'it' }: { lang?: Lang }) {
  const isEn = lang === 'en';
  const [open, setOpen] = useState(false);
  const [customize, setCustomize] = useState(false);
  const [embeds, setEmbeds] = useState(false);

  useEffect(() => {
    const existing = getConsent();
    if (!existing) {
      setOpen(true);
    } else {
      setEmbeds(existing.embeds);
    }

    const onOpen = () => {
      const current = getConsent();
      setEmbeds(Boolean(current?.embeds));
      setCustomize(true);
      setOpen(true);
    };

    const onUpdate = () => {
      const current = getConsent();
      setEmbeds(Boolean(current?.embeds));
    };

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    window.addEventListener(CONSENT_UPDATED_EVENT, onUpdate);
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
      window.removeEventListener(CONSENT_UPDATED_EVENT, onUpdate);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && getConsent()) {
        setOpen(false);
        setCustomize(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const chooseAll = () => {
    saveConsent({ embeds: true });
    setOpen(false);
    setCustomize(false);
  };

  const chooseNecessary = () => {
    saveConsent({ embeds: false });
    setOpen(false);
    setCustomize(false);
  };

  const saveCustom = () => {
    saveConsent({ embeds });
    setOpen(false);
    setCustomize(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={isEn ? 'Cookie preferences' : 'Preferenze cookie'}
      className="fixed inset-x-0 bottom-0 z-[10000] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5"
    >
      <div className="mx-auto max-w-3xl rounded-2xl border border-white/[0.12] bg-[#0F1120]/95 p-4 text-slate-200 shadow-[0_24px_80px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-space-grotesk text-sm font-bold text-white sm:text-base">
                {isEn
                  ? 'Privacy & Cookie Preferences'
                  : 'Privacy e Preferenze Cookie'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {isEn ? (
                  <>
                    We use only technical local storage for progress, language,
                    and custom maps. Third-party YouTube video embeds load only
                    with your explicit consent. See our{' '}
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
                    Usiamo solo storage tecnico locale per lingua, progressi e
                    mappe salvate. Gli embed video di YouTube vengono caricati
                    solo dopo il tuo consenso esplicito. Consulta{' '}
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

          {getConsent() && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setCustomize(false);
              }}
              aria-label={isEn ? 'Close' : 'Chiudi'}
              className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-white/10 text-slate-400 transition-colors hover:border-white/25 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {customize && (
          <div className="mt-4 space-y-2.5 rounded-xl border border-white/[0.08] bg-[#090A14] p-3.5 sm:p-4">
            <label className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-white sm:text-sm">
                  {isEn
                    ? 'Strictly Necessary Storage'
                    : 'Storage Tecnico Necessario'}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {isEn
                    ? 'Language preference, roadmap progress, bookmarks, and saved maps.'
                    : 'Preferenza lingua, avanzamento roadmap, segnalibri e mappe locali.'}
                </p>
              </div>
              <input
                type="checkbox"
                checked
                disabled
                className="mt-1 h-5 w-5 accent-violet-500"
              />
            </label>

            <div className="border-t border-white/[0.06] pt-2.5">
              <label className="flex cursor-pointer items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-white sm:text-sm">
                    {isEn
                      ? 'Third-Party Embeds (YouTube)'
                      : 'Embed Terze Parti (YouTube)'}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {isEn
                      ? 'Allows embedded videos on /videos to load directly from YouTube.'
                      : 'Consente di caricare i player video integrati direttamente da YouTube.'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={embeds}
                  onChange={(e) => setEmbeds(e.target.checked)}
                  className="mt-1 h-5 w-5 cursor-pointer accent-cyan-400"
                />
              </label>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={chooseNecessary}
            className="min-h-[44px] cursor-pointer rounded-xl border border-white/[0.14] bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/30 hover:bg-white/[0.08]"
          >
            {isEn ? 'Necessary Only' : 'Solo Necessari'}
          </button>

          {customize ? (
            <button
              type="button"
              onClick={saveCustom}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/20 px-4 py-2.5 text-xs font-semibold text-violet-100 transition-colors hover:bg-violet-500/30"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{isEn ? 'Save Preferences' : 'Salva Preferenze'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCustomize(true)}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-violet-400/45 hover:bg-violet-500/15"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{isEn ? 'Customize' : 'Personalizza'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={chooseAll}
            className="min-h-[44px] cursor-pointer rounded-xl border border-cyan-400/40 bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
          >
            {isEn ? 'Accept All' : 'Accetta Tutti'}
          </button>
        </div>
      </div>
    </div>
  );
}
