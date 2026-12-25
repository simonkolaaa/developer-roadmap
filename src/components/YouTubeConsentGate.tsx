import { useEffect, useState } from 'react';
import { ExternalLink, Play, Shield } from 'lucide-react';
import {
  CONSENT_UPDATED_EVENT,
  hasEmbedConsent,
  saveConsent,
} from '../lib/cookie-consent';
import type { Lang } from '../i18n/ui';

export function YouTubeConsentGate({
  embedUrl,
  title,
  lang = 'it',
}: {
  embedUrl: string;
  title: string;
  lang?: Lang;
}) {
  const isEn = lang === 'en';
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    setAllowed(hasEmbedConsent());
    const handler = () => setAllowed(hasEmbedConsent());
    window.addEventListener(CONSENT_UPDATED_EVENT, handler);
    return () => window.removeEventListener(CONSENT_UPDATED_EVENT, handler);
  }, []);

  const watchUrl = embedUrl.replace(
    'https://www.youtube.com/embed/',
    'https://www.youtube.com/watch?v=',
  );

  if (allowed) {
    return (
      <iframe
        src={embedUrl}
        title={title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="aspect-video w-full rounded-2xl border border-white/[0.08] bg-black"
      />
    );
  }

  return (
    <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0F1120] p-6 text-center sm:p-10">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
        <Shield className="h-5 w-5" />
      </div>
      <h2 className="font-space-grotesk text-lg font-bold text-white sm:text-xl">
        {isEn
          ? 'External Video (YouTube)'
          : 'Contenuto Video Esterno (YouTube)'}
      </h2>
      <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-400 sm:text-sm">
        {isEn
          ? 'To protect your privacy, YouTube embeds are blocked until you give consent. Accepting enables embedded playback and saves your preference locally.'
          : 'Per tutelare la tua privacy, gli embed di YouTube restano bloccati finché non dai il consenso. Accettando attivi il player integrato e salvi la preferenza nel browser.'}
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => saveConsent({ embeds: true })}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-violet-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-500 sm:text-sm"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>
            {isEn
              ? 'Enable YouTube & Watch'
              : 'Attiva YouTube e guarda'}
          </span>
        </button>

        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/45 hover:text-white sm:text-sm"
        >
          <span>{isEn ? 'Open on YouTube' : 'Apri su YouTube'}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
