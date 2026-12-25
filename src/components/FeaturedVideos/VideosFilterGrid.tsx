import React, { useMemo, useState } from 'react';
import { Clock, Play, ArrowRight, Search } from 'lucide-react';
import { formatDuration, localizePath, type Lang } from '../../i18n/ui';

export interface VideoSummaryItem {
  id: string;
  title: string;
  description: string;
  duration: string;
}

const TOPICS = [
  { key: 'all', it: 'Tutti', en: 'All', match: '' },
  {
    key: 'auth',
    it: 'Sicurezza e Auth',
    en: 'Auth & Security',
    match: 'auth|jwt|oauth|session|cors|ssl|tls|security|password|sso|token',
  },
  {
    key: 'db',
    it: 'Database',
    en: 'Databases',
    match: 'sql|acid|database|index|mongo|redis|postgres|cache|replication|sharding',
  },
  {
    key: 'arch',
    it: 'Architetture',
    en: 'Architecture',
    match: 'api|rest|graphql|microservice|event|queue|scaling|load|system|docker|container|kubernetes',
  },
  {
    key: 'net',
    it: 'Rete e Web',
    en: 'Networking & Web',
    match: 'http|dns|tcp|udp|network|browser|websocket|grpc|cdn|ip',
  },
];

export function VideosFilterGrid({
  videos,
  lang = 'it',
}: {
  videos: VideoSummaryItem[];
  lang?: Lang;
}) {
  const [query, setQuery] = useState('');
  const [topicKey, setTopicKey] = useState('all');
  const isEn = lang === 'en';

  const filtered = useMemo(() => {
    const activeTopic = TOPICS.find((t) => t.key === topicKey);
    const regex = activeTopic?.match ? new RegExp(activeTopic.match, 'i') : null;
    const q = query.trim().toLowerCase();

    return videos.filter((v) => {
      const hay = `${v.title} ${v.description} ${v.id}`.toLowerCase();
      if (regex && !regex.test(hay)) return false;
      if (q && !hay.includes(q)) return false;
      return true;
    });
  }, [videos, query, topicKey]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((item) => {
            const active = topicKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTopicKey(item.key)}
                className={`min-h-[40px] cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-violet-400/50 bg-violet-500/20 text-white'
                    : 'border-white/[0.1] bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white'
                }`}
              >
                {isEn ? item.en : item.it}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isEn ? 'Search videos...' : 'Cerca video...'}
            className="min-h-[44px] w-full rounded-full border border-white/[0.12] bg-[#0F1120] py-2 pr-4 pl-10 text-base text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card p-10 text-center text-sm text-slate-400">
          {isEn
            ? 'No videos match your filter.'
            : 'Nessun video trovato per questa ricerca.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((video, idx) => {
            const duration = video.duration
              ? formatDuration(video.duration, lang)
              : '';
            return (
              <a
                key={video.id}
                href={localizePath(`/videos/${video.id}`, lang)}
                data-astro-prefetch="hover"
                className="surface-card group flex min-h-[72px] cursor-pointer items-center justify-between gap-4 px-4 py-3.5 hover:-translate-y-0.5 sm:px-5 sm:py-4"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="hidden font-mono text-[10px] font-semibold text-slate-500 tabular-nums sm:inline">
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-500/25 bg-violet-500/10 text-violet-300 transition-colors group-hover:border-cyan-400/45 group-hover:bg-cyan-400/15 group-hover:text-cyan-300">
                    <Play className="h-4 w-4 fill-current" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-space-grotesk truncate text-sm font-bold text-slate-100 group-hover:text-white sm:text-base">
                      {video.title}
                    </h3>
                    {video.description && (
                      <p className="mt-0.5 truncate text-xs text-slate-400">
                        {video.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  {duration && (
                    <span className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-[#0F1120] px-2.5 py-1 font-mono text-[10px] text-slate-300 sm:inline-flex">
                      <Clock className="h-3 w-3 text-cyan-400" />
                      {duration}
                    </span>
                  )}
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.02] text-slate-400 transition-colors group-hover:border-violet-400/45 group-hover:text-white">
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
