import type { VideoFileType } from '../../lib/video';
import { Play, Clock, ArrowUpRight } from 'lucide-react';
import { localizePath, type Lang } from '../../i18n/ui';

export interface VideoListItemProps {
  video: VideoFileType;
  index?: number;
  lang?: Lang;
}

export function VideoListItem(props: VideoListItemProps) {
  const { video, index = 0, lang = 'it' } = props;
  const { frontmatter, id } = video;
  const indexNum = String((frontmatter as any).order || index + 1).padStart(2, '0');

  return (
    <a
      className="group relative flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#080811]/90 px-5 py-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-purple-400/50 hover:bg-[#0D0D1C] hover:shadow-[0_14px_35px_rgba(139,92,246,0.15)]"
      href={localizePath(`/videos/${id}`, lang)}
      data-cursor="view"
    >
      {/* Bottom accent bar */}
      <div className="pointer-events-none absolute right-5 bottom-0 left-5 h-[1px] origin-left scale-x-0 bg-gradient-to-r from-purple-400 via-cyan-400 to-lime-300 transition-transform duration-500 group-hover:scale-x-100" />

      {/* Left: Index + Play icon + Title & Description */}
      <div className="relative z-10 flex min-w-0 items-center gap-4">
        <span className="hidden font-mono text-[10px] font-bold tracking-widest text-zinc-500 transition-colors group-hover:text-purple-400 sm:inline tabular-nums">
          {indexNum}
        </span>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-purple-400 transition-all duration-300 group-hover:scale-105 group-hover:border-purple-400/50 group-hover:bg-purple-500/20 group-hover:text-white">
          <Play className="h-4 w-4 fill-current" />
        </div>

        <div className="min-w-0">
          <h3 className="font-display truncate text-sm font-bold tracking-tight text-zinc-100 transition-colors group-hover:text-cyan-200 sm:text-base">
            {frontmatter.title}
          </h3>
          {frontmatter.description && (
            <p className="mt-0.5 truncate text-xs text-zinc-400">
              {frontmatter.description}
            </p>
          )}
        </div>
      </div>

      {/* Right: Duration + Arrow */}
      <div className="relative z-10 flex shrink-0 items-center gap-3">
        {frontmatter.duration && (
          <span className="hidden items-center gap-1 rounded-full border border-white/10 bg-black/50 px-2.5 py-1 font-mono text-[10px] text-zinc-300 sm:inline-flex">
            <Clock className="h-3 w-3 text-cyan-400" />
            {frontmatter.duration}
          </span>
        )}
        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 transition-all duration-300 group-hover:border-purple-400/50 group-hover:bg-purple-500/20 group-hover:text-white">
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
      </div>
    </a>
  );
}
