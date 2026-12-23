import { AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react';
import { Equipment } from '../../types';
import { StatusBadge } from '../ui/Badge';

export function AttentionList({
  items,
  onInspect,
}: {
  items: Equipment[];
  onInspect: (item: Equipment) => void;
}) {
  return (
    <div className="rounded-xl border border-[#162a45] bg-[#0a1424] p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-semibold text-white">Requiring Attention</h2>
        </div>
        <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-300 tabular-nums">
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="mt-5 flex items-center gap-3 rounded-lg border border-emerald-500/25 bg-emerald-500/8 p-4 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>All fleet assets are operational or on standby. No action required.</span>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-[#14253d]">
          {items.slice(0, 6).map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onInspect(item)}
                className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[#0e1c30]/70 px-2 -mx-2 rounded-lg"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-cyan-300">
                      {item.code}
                    </span>
                    <span className="truncate text-xs font-medium text-white">{item.name}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">{item.location}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge status={item.status} compact />
                  <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
