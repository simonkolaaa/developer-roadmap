import { cn } from '../../lib/classname.ts';

type CategoryFilterButtonProps = {
  category: string;
  count?: number;
  selected: boolean;
  onClick: () => void;
};

export function CategoryFilterButton(props: CategoryFilterButtonProps) {
  const { category, count, selected, onClick } = props;

  return (
    <button
      className={cn(
        'mb-1 flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-sm font-medium transition-colors duration-150',
        selected
          ? 'border-violet-400/45 bg-violet-500/20 text-white'
          : 'border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-slate-100',
      )}
      type="button"
      onClick={onClick}
    >
      <span className="truncate">{category}</span>
      {typeof count === 'number' && (
        <span
          className={cn(
            'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] tabular-nums',
            selected
              ? 'bg-violet-400/25 text-violet-100'
              : 'bg-white/[0.05] text-slate-400',
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
