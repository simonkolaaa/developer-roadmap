import { Sparkles } from 'lucide-react';
import { cn } from '../../../lib/classname';

type CreateRoadmapButtonProps = {
  className?: string;
  existingRoadmapCount?: number;
  text?: string;
  teamId?: string;
};

export function CreateRoadmapButton(props: CreateRoadmapButtonProps) {
  const {
    className,
    text = 'Genera Roadmap con AI',
  } = props;

  return (
    <a
      href="/ai"
      className={cn(
        'group flex h-full w-full items-center justify-center gap-2 overflow-hidden rounded-full border border-violet-500/30 bg-violet-500/10 px-6 py-3 font-mono text-xs font-semibold tracking-[0.2em] text-violet-200 uppercase transition-all duration-300 hover:border-cyan-400/60 hover:bg-violet-500/20 hover:text-white hover:shadow-[0_0_30px_rgba(139,92,246,0.3)] cursor-pointer',
        className,
      )}
    >
      <Sparkles size={14} className="text-cyan-400 transition-transform duration-300 group-hover:rotate-12" />
      <span>{text}</span>
    </a>
  );
}
