import { useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, ShieldAlert, RotateCcw } from 'lucide-react';
import { useFleet } from '../context/FleetContext';
import { Equipment } from '../types';
import { StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { cn } from '../utils/format';

export function MissionReadinessPage({
  onInspect,
}: {
  onInspect: (item: Equipment) => void;
}) {
  const { equipment } = useFleet();
  const [missionName, setMissionName] = useState('Harbor Intake Hull Survey — Sector 4');
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    equipment.slice(0, 5).map((item) => item.id)
  );

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedEquipment = useMemo(
    () => equipment.filter((item) => selectedIds.includes(item.id)),
    [equipment, selectedIds]
  );

  const blockers = useMemo(
    () =>
      selectedEquipment.filter(
        (item) => item.status === 'OFFLINE' || item.status === 'UNDER_MAINTENANCE'
      ),
    [selectedEquipment]
  );

  const readyCount = selectedEquipment.length - blockers.length;
  const missionReadyPct =
    selectedEquipment.length > 0
      ? Math.round((readyCount / selectedEquipment.length) * 100)
      : 0;

  const isGo = selectedEquipment.length > 0 && blockers.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="w-full max-w-md">
          <label
            htmlFor="mission-name"
            className="block text-xs font-medium uppercase tracking-wider text-cyan-400/90"
          >
            Upcoming Operation
          </label>
          <input
            id="mission-name"
            type="text"
            value={missionName}
            onChange={(e) => setMissionName(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[#1f395c] bg-[#0a1424] px-3.5 py-2 text-sm font-medium text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSelectedIds(equipment.filter((i) => i.status === 'OPERATIONAL').map((i) => i.id))}
          >
            Select Operational
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedIds([])}
            disabled={selectedIds.length === 0}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear
          </Button>
        </div>
      </div>

      {/* Verdict Banner */}
      <div
        className={cn(
          'flex flex-col justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center',
          selectedEquipment.length === 0
            ? 'border-[#1f395c] bg-[#0a1424]'
            : isGo
              ? 'border-emerald-500/35 bg-emerald-500/10'
              : 'border-rose-500/35 bg-rose-500/10'
        )}
      >
        <div className="flex items-start gap-3">
          {selectedEquipment.length === 0 ? (
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
          ) : isGo ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          )}
          <div>
            <h2 className="text-base font-semibold text-white">
              {selectedEquipment.length === 0
                ? 'No equipment selected for this mission'
                : isGo
                  ? `GO — ${missionName} is ready for launch`
                  : `NO-GO — ${blockers.length} selected asset(s) require attention`}
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              {selectedEquipment.length === 0
                ? 'Check off required ROVs, sensors, tethers, and communication modules below.'
                : `${readyCount} of ${selectedEquipment.length} selected assets are Operational or Standby. Status updates live via WebSocket.`}
            </p>
          </div>
        </div>

        <div className="shrink-0 font-mono text-2xl font-bold text-white tabular-nums">
          {missionReadyPct}%
        </div>
      </div>

      {/* Checklist Grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {equipment.map((item) => {
          const checked = selectedIds.includes(item.id);
          const isBlocker = item.status === 'OFFLINE' || item.status === 'UNDER_MAINTENANCE';
          const highlightWarning = checked && isBlocker;

          return (
            <div
              key={item.id}
              className={cn(
                'flex flex-col justify-between rounded-xl border p-4 transition-colors',
                highlightWarning
                  ? 'border-rose-500/60 bg-rose-500/10'
                  : checked
                    ? 'border-cyan-500/45 bg-cyan-500/8'
                    : 'border-[#162a45] bg-[#0a1424] hover:border-[#2c4e7a]'
              )}
            >
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleItem(item.id)}
                  className="mt-1 h-4 w-4 rounded border-[#2c4e7a] bg-[#07101d] accent-cyan-400"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-cyan-300">
                      {item.code}
                    </span>
                    <StatusBadge status={item.status} compact />
                  </div>
                  <p className="mt-1 text-sm font-medium text-white">{item.name}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {item.type} · {item.location}
                  </p>
                </div>
              </label>

              {highlightWarning && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-rose-500/35 bg-[#1a0d16] px-3 py-2 text-[11px] text-rose-200">
                  <span className="flex items-center gap-1.5 font-medium">
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                    {item.status === 'OFFLINE' ? 'Offline blocker' : 'Under maintenance'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspect(item)}
                    className="font-medium text-cyan-300 hover:underline"
                  >
                    Inspect
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
