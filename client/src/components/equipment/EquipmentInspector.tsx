import { useEffect, useState } from 'react';
import {
  X,
  MapPin,
  Wrench,
  Calendar,
  History,
  Pencil,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import { Equipment, EquipmentStatus, EquipmentStatusHistory } from '../../types';
import { api } from '../../services/api';
import { StatusBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import {
  EQUIPMENT_STATUS_OPTIONS,
  STATUS_META,
  cn,
  formatDate,
  formatRelativeTime,
} from '../../utils/format';

export function EquipmentInspector({
  equipment,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
}: {
  equipment: Equipment | null;
  onClose: () => void;
  onEdit: (item: Equipment) => void;
  onDelete: (item: Equipment) => void;
  onStatusChange: (item: Equipment, status: EquipmentStatus, note?: string) => Promise<void>;
}) {
  const [history, setHistory] = useState<EquipmentStatusHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState<EquipmentStatus | null>(null);

  useEffect(() => {
    if (!equipment) return;
    let active = true;
    setLoadingHistory(true);
    api.equipment
      .history(equipment.id)
      .then((rows) => {
        if (active) setHistory(rows);
      })
      .catch(() => {
        if (active) setHistory([]);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [equipment?.id, equipment?.updatedAt, equipment?.status]);

  useEffect(() => {
    if (!equipment) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [equipment, onClose]);

  if (!equipment) return null;

  const handleQuickStatus = async (nextStatus: EquipmentStatus) => {
    if (nextStatus === equipment.status) return;
    setUpdatingStatus(nextStatus);
    try {
      await onStatusChange(equipment, nextStatus, statusNote.trim());
      setStatusNote('');
    } finally {
      setUpdatingStatus(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-[#02060d]/65 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#1f395c] bg-[#081220] shadow-2xl shadow-black/70 animate-slide-in-right">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#162a45] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-cyan-400">
                {equipment.code}
              </span>
              <StatusBadge status={equipment.status} compact />
            </div>
            <h2 className="mt-1 truncate text-lg font-semibold text-white">
              {equipment.name}
            </h2>
            <p className="text-xs text-slate-400">{equipment.type}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-[#162a45] hover:text-white"
            aria-label="Close inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Quick status switcher */}
          <section className="rounded-xl border border-[#162a45] bg-[#0a1424] p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Change Status
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {EQUIPMENT_STATUS_OPTIONS.map((statusOption) => {
                const active = equipment.status === statusOption;
                const meta = STATUS_META[statusOption];
                return (
                  <button
                    key={statusOption}
                    type="button"
                    disabled={active || updatingStatus !== null}
                    onClick={() => handleQuickStatus(statusOption)}
                    className={cn(
                      'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors',
                      active
                        ? cn(meta.bgClass, meta.borderClass, meta.textClass)
                        : 'border-[#1f395c] bg-[#07101d] text-slate-300 hover:border-cyan-500/40 hover:text-white disabled:opacity-50'
                    )}
                  >
                    <span className={cn('h-2 w-2 rounded-full shrink-0', meta.dotClass)} />
                    <span className="truncate">
                      {updatingStatus === statusOption ? 'Updating…' : meta.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Optional note for status change…"
              className="mt-3 w-full rounded-lg border border-[#1a2f4d] bg-[#07101d] px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </section>

          {/* Details */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Asset Specifications
            </h3>
            <div className="divide-y divide-[#14253d] rounded-xl border border-[#162a45] bg-[#0a1424] text-xs">
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="flex items-center gap-2 text-slate-400">
                  <MapPin className="h-3.5 w-3.5" /> Location
                </span>
                <span className="text-right font-medium text-slate-100">{equipment.location}</span>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="flex items-center gap-2 text-slate-400">
                  <Wrench className="h-3.5 w-3.5" /> Last Maintenance
                </span>
                <span className="text-right font-medium text-slate-100">
                  {formatDate(equipment.lastMaintenanceDate)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="flex items-center gap-2 text-slate-400">
                  <Calendar className="h-3.5 w-3.5" /> Last Updated
                </span>
                <span className="text-right font-mono text-[11px] text-slate-300">
                  {formatRelativeTime(equipment.updatedAt)}
                </span>
              </div>
            </div>
            {equipment.description && (
              <p className="rounded-xl border border-[#162a45] bg-[#0a1424] p-4 text-xs leading-relaxed text-slate-300">
                {equipment.description}
              </p>
            )}
          </section>

          {/* Status history */}
          <section>
            <div className="flex items-center gap-2">
              <History className="h-3.5 w-3.5 text-cyan-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Status History
              </h3>
            </div>
            <div className="mt-3 space-y-2.5">
              {loadingHistory ? (
                <>
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </>
              ) : history.length === 0 ? (
                <p className="text-xs text-slate-500">No history records found.</p>
              ) : (
                history.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-[#162a45] bg-[#0a1424] p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 font-medium">
                      {entry.previousStatus ? (
                        <>
                          <span className="text-slate-400">
                            {STATUS_META[entry.previousStatus].shortLabel}
                          </span>
                          <ArrowRight className="h-3 w-3 text-slate-500" />
                        </>
                      ) : (
                        <span className="text-slate-500">Initialized as</span>
                      )}
                      <span className={STATUS_META[entry.newStatus].textClass}>
                        {STATUS_META[entry.newStatus].label}
                      </span>
                    </div>
                    {entry.note && (
                      <p className="mt-1 text-[11px] text-slate-300">{entry.note}</p>
                    )}
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{entry.changedByName}</span>
                      <span>{formatRelativeTime(entry.createdAt)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Footer actions */}
        <div className="flex items-center gap-2.5 border-t border-[#162a45] bg-[#07101d] px-5 py-3.5">
          <Button variant="secondary" className="flex-1" onClick={() => onEdit(equipment)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit Details
          </Button>
          <Button variant="danger" onClick={() => onDelete(equipment)} aria-label="Delete equipment">
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </aside>
    </div>
  );
}
