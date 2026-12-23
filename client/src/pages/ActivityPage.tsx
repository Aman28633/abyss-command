import { useMemo, useState } from 'react';
import { Activity, PlusCircle, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { useFleet } from '../context/FleetContext';
import { ActivityAction } from '../types';
import { cn, formatTimestamp } from '../utils/format';
import { EmptyState } from '../components/ui/EmptyState';

export function ActivityPage() {
  const { activity } = useFleet();
  const [actionFilter, setActionFilter] = useState<ActivityAction | 'ALL'>('ALL');

  const filtered = useMemo(() => {
    if (actionFilter === 'ALL') return activity;
    return activity.filter((item) => item.action === actionFilter);
  }, [activity, actionFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-cyan-400/90">
            Operational Audit Log
          </p>
          <p className="mt-0.5 text-sm text-slate-400">
            Real-time timeline of fleet creations, modifications, status transitions, and removals.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ALL', 'All'],
              ['CREATED', 'Created'],
              ['STATUS_CHANGED', 'Status Changes'],
              ['UPDATED', 'Updated'],
              ['DELETED', 'Deleted'],
            ] as Array<[ActivityAction | 'ALL', string]>
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setActionFilter(value)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                actionFilter === value
                  ? 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200'
                  : 'border-[#1a2f4d] bg-[#0a1424] text-slate-400 hover:text-slate-200'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No matching activity entries"
          description="Events will appear here automatically as operators modify fleet equipment."
        />
      ) : (
        <div className="divide-y divide-[#14253d] rounded-xl border border-[#162a45] bg-[#0a1424]">
          {filtered.map((entry) => {
            const meta =
              entry.action === 'CREATED'
                ? { Icon: PlusCircle, label: 'Created', badge: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10' }
                : entry.action === 'STATUS_CHANGED'
                  ? { Icon: RefreshCw, label: 'Status', badge: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10' }
                  : entry.action === 'DELETED'
                    ? { Icon: Trash2, label: 'Deleted', badge: 'text-rose-300 border-rose-500/30 bg-rose-500/10' }
                    : { Icon: Pencil, label: 'Updated', badge: 'text-amber-300 border-amber-500/30 bg-amber-500/10' };

            const Icon = meta.Icon;

            return (
              <div key={entry.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border', meta.badge)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-cyan-300">
                        {entry.equipmentCode}
                      </span>
                      <span className="text-sm font-medium text-white">{entry.summary}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Operator: <span className="text-slate-200">{entry.userName}</span>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 pl-11 sm:pl-0">
                  <span className={cn('rounded-full border px-2 py-0.5 text-[11px] font-medium', meta.badge)}>
                    {meta.label}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {new Date(entry.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}{' '}
                    · {formatTimestamp(entry.createdAt)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
