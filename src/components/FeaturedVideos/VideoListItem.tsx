import type { VideoFileType } from '../../lib/video';
import { Play, Clock, ArrowRight } from 'lucide-react';
import { formatDuration, localizePath, type Lang } from '../../i18n/ui';

export interface VideoListItemProps {
  video: VideoFileType;
  index?: number;
  lang?: Lang;
}

export function VideoListItem(props: VideoListItemProps) {
  const { video, index = 0, lang = 'it' } = props;
  const { frontmatter, id } = video;
  const indexNum = String((frontmatter as any).order || index + 1).padStart(2, '0');
  const duration = frontmatter.duration
    ? formatDuration(frontmatter.duration, lang)
    : '';

  return (
    <a
      className="surface-card group flex min-h-[72px] cursor-pointer items-center justify-between gap-4 px-4 py-3.5 hover:-translate-y-0.5 sm:px-5 sm:py-4"
      href={localizePath(`/videos/${id}`, lang)}
      data-astro-prefetch="hover"
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <span className="hidden font-mono text-[10px] font-semibold text-slate-500 transition-colors group-hover:text-violet-300 tabular-nums sm:inline">
          {indexNum}
        </span>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-500/25 bg-violet-500/10 text-violet-300 transition-colors group-hover:border-cyan-400/45 group-hover:bg-cyan-400/15 group-hover:text-cyan-300">
          <Play className="h-4 w-4 fill-current" />
        </div>

        <div className="min-w-0">
          <h3 className="font-space-grotesk truncate text-sm font-bold tracking-tight text-slate-100 transition-colors group-hover:text-white sm:text-base">
            {frontmatter.title}
          </h3>
          {frontmatter.description && (
            <p className="mt-0.5 truncate text-xs text-slate-400">
              {frontmatter.description}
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
}
