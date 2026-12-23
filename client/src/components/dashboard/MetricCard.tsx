import { LucideIcon } from 'lucide-react';
import { cn } from '../../utils/format';

export function MetricCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = 'cyan',
  onClick,
}: {
  label: string;
  value: number;
  sublabel?: string;
  icon: LucideIcon;
  accent?: 'cyan' | 'emerald' | 'amber' | 'rose';
  onClick?: () => void;
}) {
  const accentStyles = {
    cyan: 'border-cyan-500/25 bg-cyan-500/10 text-cyan-300',
    emerald: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
    amber: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
    rose: 'border-rose-500/25 bg-rose-500/10 text-rose-300',
  }[accent];

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'flex w-full flex-col justify-between rounded-xl border border-[#162a45] bg-[#0a1424] p-5 text-left transition-colors',
        onClick && 'cursor-pointer hover:border-[#2c4e7a] hover:bg-[#0d192c]'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <span
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
            accentStyles
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-4">
        <span className="font-mono text-3xl font-bold tracking-tight text-white tabular-nums">
          {value}
        </span>
        {sublabel && <p className="mt-1 text-xs text-slate-400">{sublabel}</p>}
      </div>
    </Tag>
  );
}
