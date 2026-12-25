import type { VideoFileType } from '../../lib/video';
import { VideoListItem } from './VideoListItem';
import { ArrowRight, Film } from 'lucide-react';
import { localizePath, type Lang } from '../../i18n/ui';

export interface FeaturedVideoListProps {
  heading: string;
  videos: VideoFileType[];
  totalVideos?: number;
  lang?: Lang;
}

export function FeaturedVideoList(props: FeaturedVideoListProps) {
  const { heading, videos, totalVideos = videos.length, lang = 'it' } = props;
  const isEn = lang === 'en';

  return (
    <section className="container">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <span className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.22em] text-cyan-400 uppercase">
            <Film className="h-3.5 w-3.5" />
            <span>
              // 06 · {isEn ? 'TECHNICAL VIDEOS' : 'VIDEO TECNICI'}
            </span>
          </span>
          <h2 className="font-space-grotesk mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {heading}
          </h2>
        </div>

        <div className="text-right">
          <span className="font-space-grotesk gradient-text text-2xl font-extrabold tabular-nums">
            {totalVideos}
          </span>
          <span className="block font-mono text-[9px] tracking-widest text-slate-500 uppercase">
            {isEn ? 'EPISODES' : 'EPISODI'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {videos.map((video, i) => (
          <VideoListItem key={video.id} video={video} index={i} lang={lang} />
        ))}
      </div>

      <div className="mt-9 flex justify-center">
        <a
          href={localizePath('/videos', lang)}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.03] px-6 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:border-violet-400/50 hover:bg-violet-500/15"
        >
          <span>
            {isEn
              ? `Explore all ${totalVideos} videos`
              : `Esplora tutti i ${totalVideos} video`}
          </span>
          <ArrowRight className="h-4 w-4 text-cyan-400" />
        </a>
      </div>
    </section>
  );
}
