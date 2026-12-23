import { PlusCircle, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { ActivityLog } from '../../types';
import { cn, formatRelativeTime } from '../../utils/format';

export function ActivityFeed({
  items,
  limit,
  onViewAll,
}: {
  items: ActivityLog[];
  limit?: number;
  onViewAll?: () => void;
}) {
  const visible = limit ? items.slice(0, limit) : items;

  return (
    <div className="rounded-xl border border-[#162a45] bg-[#0a1424] p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">Recent Activity</h2>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-medium text-cyan-400 transition-colors hover:text-cyan-300"
          >
            View all
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="mt-4 text-xs text-slate-400">No operational events recorded yet.</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {visible.map((entry) => {
            const meta =
              entry.action === 'CREATED'
                ? { Icon: PlusCircle, color: 'text-emerald-400 bg-emerald-500/12 border-emerald-500/25' }
                : entry.action === 'STATUS_CHANGED'
                  ? { Icon: RefreshCw, color: 'text-cyan-400 bg-cyan-500/12 border-cyan-500/25' }
                  : entry.action === 'DELETED'
                    ? { Icon: Trash2, color: 'text-rose-400 bg-rose-500/12 border-rose-500/25' }
                    : { Icon: Pencil, color: 'text-amber-400 bg-amber-500/12 border-amber-500/25' };

            const Icon = meta.Icon;

            return (
              <li key={entry.id} className="flex items-start gap-3">
                <span
                  className={cn(
                    'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border',
                    meta.color
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs leading-snug text-slate-200">{entry.summary}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                    <span>{entry.userName}</span>
                    <span>•</span>
                    <span className="tabular-nums">{formatRelativeTime(entry.createdAt)}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
