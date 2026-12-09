import type { VideoFileType } from '../../lib/video';
import { VideoListItem } from './VideoListItem';
import { ArrowUpRight, Film } from 'lucide-react';
import { localizePath, type Lang } from '../../i18n/ui';

export interface FeaturedVideoListProps {
  heading: string;
  videos: VideoFileType[];
  totalVideos?: number;
  lang?: Lang;
}

export function FeaturedVideoList(props: FeaturedVideoListProps) {
  const { heading, videos, totalVideos = videos.length, lang = 'it' } = props;

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-8">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.25em] text-cyan-400 uppercase">
            <Film className="h-3.5 w-3.5" />
            <span>[06] VISUAL MASTERCLASSES // ILLUSTRATED VIDEOS</span>
          </span>
          <h2 className="font-display mt-2 text-3xl font-black tracking-tight text-white uppercase sm:text-4xl">
            {heading}
          </h2>
        </div>
        <div className="text-right">
          <span className="font-display bg-gradient-to-r from-cyan-300 to-purple-400 bg-clip-text text-3xl font-black text-transparent">
            {videos.length}
          </span>
          <span className="block font-mono text-[9px] tracking-[0.22em] text-zinc-400 uppercase">
            {lang === 'en' ? 'FEATURED EPISODES' : 'EPISODI IN EVIDENZA'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {videos.map((video, i) => (
          <VideoListItem
            key={video.id}
            video={video}
            index={i}
            lang={lang}
          />
        ))}
      </div>

      <div className="mt-10 flex justify-center">
        <a
          href={localizePath('/videos', lang)}
          className="group inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-7 py-3.5 font-mono text-xs font-bold tracking-[0.2em] text-white uppercase backdrop-blur-xl transition-all duration-300 hover:border-purple-400 hover:bg-purple-500/20"
        >
          <span>
            {lang === 'en'
              ? `EXPLORE ALL ${totalVideos} TECH VIDEOS`
              : `ESPLORA TUTTI I ${totalVideos} VIDEO TECNICI`}
          </span>
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>
      </div>
    </section>
  );
}
