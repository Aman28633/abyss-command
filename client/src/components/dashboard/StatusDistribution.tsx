import { EquipmentStatus } from '../../types';
import { EQUIPMENT_STATUS_OPTIONS, STATUS_META, cn } from '../../utils/format';

export function StatusDistribution({
  counts,
  total,
  onSelectStatus,
}: {
  counts: Record<EquipmentStatus, number>;
  total: number;
  onSelectStatus?: (status: EquipmentStatus) => void;
}) {
  return (
    <div className="rounded-xl border border-[#162a45] bg-[#0a1424] p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">Status Distribution</h2>
        <span className="font-mono text-xs text-slate-400 tabular-nums">{total} assets</span>
      </div>

      {/* Stacked bar */}
      <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[#07101d]">
        {total > 0 &&
          EQUIPMENT_STATUS_OPTIONS.map((status) => {
            const pct = (counts[status] / total) * 100;
            if (pct === 0) return null;
            return (
              <div
                key={status}
                className={cn('h-full transition-all duration-300', STATUS_META[status].barClass)}
                style={{ width: `${pct}%` }}
                title={`${STATUS_META[status].label}: ${counts[status]}`}
              />
            );
          })}
      </div>

      <div className="mt-5 space-y-2.5">
        {EQUIPMENT_STATUS_OPTIONS.map((status) => {
          const meta = STATUS_META[status];
          const count = counts[status];
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <button
              key={status}
              type="button"
              onClick={() => onSelectStatus?.(status)}
              className="flex w-full items-center justify-between rounded-lg border border-transparent px-2.5 py-2 text-left transition-colors hover:border-[#1f395c] hover:bg-[#0e1c30]"
            >
              <div className="flex items-center gap-2.5">
                <span className={cn('h-2.5 w-2.5 rounded-full', meta.dotClass)} />
                <span className="text-xs font-medium text-slate-200">{meta.label}</span>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                <span className="text-slate-400">{pct}%</span>
                <span className="w-6 text-right font-semibold text-white">{count}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
