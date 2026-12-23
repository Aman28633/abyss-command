import { Info } from 'lucide-react';
import { Tooltip } from '../ui/Tooltip';

export function ReadinessGauge({
  readinessIndex,
  operational,
  standby,
  total,
}: {
  readinessIndex: number;
  operational: number;
  standby: number;
  total: number;
}) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, readinessIndex));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const tone =
    clamped >= 75
      ? { stroke: '#22d3ee', text: 'text-cyan-300', label: 'Mission Ready' }
      : clamped >= 50
        ? { stroke: '#f59e0b', text: 'text-amber-300', label: 'Reduced Capacity' }
        : { stroke: '#f43f5e', text: 'text-rose-300', label: 'Action Required' };

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-[#162a45] bg-[#0a1424] p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-semibold text-white">Fleet Readiness Index</h2>
            <Tooltip
              content={
                <span>
                  Percentage of fleet assets immediately deployable or on standby.
                  <br />
                  <strong className="mt-1 block font-mono text-[11px] text-cyan-300">
                    ((Operational + Standby) / Total) × 100
                  </strong>
                </span>
              }
            >
              <button
                type="button"
                className="text-slate-500 transition-colors hover:text-cyan-300"
                aria-label="Readiness formula details"
              >
                <Info className="h-3.5 w-3.5" />
              </button>
            </Tooltip>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            <span className={tone.text}>{tone.label}</span>
          </p>
        </div>
      </div>

      <div className="my-4 flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
        <div className="relative h-32 w-32 shrink-0">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="#12233b"
              strokeWidth="10"
            />
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={tone.stroke}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-2xl font-bold text-white tabular-nums">
              {clamped}%
            </span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">Ready</span>
          </div>
        </div>

        <div className="w-full space-y-2 text-xs">
          <div className="rounded-lg border border-[#162a45] bg-[#07101d] px-3 py-2 font-mono text-[11px] text-cyan-300/95">
            ({operational} + {standby}) / {total || 0} × 100 = {clamped}%
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Formula: <span className="text-slate-200">(Operational + Standby) / Total × 100</span>
          </p>
        </div>
      </div>
    </div>
  );
}
