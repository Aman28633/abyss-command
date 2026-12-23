import { useMemo, useState } from 'react';
import {
  Boxes,
  CheckCircle2,
  Wrench,
  Power,
  Info,
  Search,
  MapPin,
  MoreVertical,
  ArrowRight,
  Calendar,
  Pencil,
  Trash2,
  Eye,
} from 'lucide-react';
import { useFleet } from '../context/FleetContext';
import { Equipment, EquipmentStatus, PageRoute } from '../types';
import {
  EQUIPMENT_STATUS_OPTIONS,
  STATUS_META,
  cn,
  computeReadiness,
} from '../utils/format';
import { EquipmentTypeIcon } from '../components/equipment/EquipmentTypeIcon';
import { Tooltip } from '../components/ui/Tooltip';
import { Skeleton } from '../components/ui/Skeleton';
import { Button } from '../components/ui/Button';

export function DashboardPage({
  onNavigate,
  onFilterStatus,
  onInspectEquipment,
  onEditEquipment,
  onDeleteEquipment,
  onQuickStatusChange,
}: {
  onNavigate: (page: PageRoute) => void;
  onFilterStatus: (status: EquipmentStatus) => void;
  onInspectEquipment: (item: Equipment) => void;
  onEditEquipment: (item: Equipment) => void;
  onDeleteEquipment: (item: Equipment) => void;
  onQuickStatusChange: (item: Equipment, status: EquipmentStatus) => Promise<void>;
}) {
  const { equipment, activity, loading, error, refreshAll } = useFleet();
  const [search, setSearch] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null);

  const filteredTableItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = !q
      ? equipment
      : equipment.filter(
          (i) =>
            i.code.toLowerCase().includes(q) ||
            i.name.toLowerCase().includes(q) ||
            i.type.toLowerCase().includes(q) ||
            i.location.toLowerCase().includes(q)
        );
    return list.slice(0, 8);
  }, [equipment, search]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[...Array(4)].map((_, idx) => (
            <Skeleton key={idx} className="h-20 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-6 text-sm text-rose-200">
        <p className="font-semibold">Unable to load equipment overview</p>
        <p className="mt-1 text-xs">{error}</p>
        <Button variant="secondary" size="sm" className="mt-4" onClick={refreshAll}>
          Retry Sync
        </Button>
      </div>
    );
  }

  const m = computeReadiness(equipment);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (m.readinessIndex / 100) * circumference;

  const readyPct = m.total > 0 ? Math.round(((m.operational + m.standby) / m.total) * 100) : 0;
  const standbyPct = m.total > 0 ? Math.round((m.standby / m.total) * 100) : 0;
  const maintPct = m.total > 0 ? Math.round((m.maintenance / m.total) * 100) : 0;
  const offPct = m.total > 0 ? Math.round((m.offline / m.total) * 100) : 0;
  const opPct = m.total > 0 ? Math.round((m.operational / m.total) * 100) : 0;

  const handleStatus = async (item: Equipment, status: EquipmentStatus) => {
    if (item.status === status) return;
    setPendingStatusId(item.id);
    try {
      await onQuickStatusChange(item, status);
    } finally {
      setPendingStatusId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Row 1: 4 Compact Horizontal KPI Cards matching reference */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          {
            label: 'Total equipment',
            value: m.total,
            Icon: Boxes,
            iconTone: 'text-[var(--text-secondary)] bg-[var(--bg-surface-muted)] border-[var(--border-subtle)]',
            onClick: () => onNavigate('equipment'),
          },
          {
            label: 'Operational',
            value: m.operational,
            Icon: CheckCircle2,
            iconTone: 'text-emerald-400 bg-emerald-500/12 border-emerald-500/25',
            onClick: () => onFilterStatus('OPERATIONAL'),
          },
          {
            label: 'Maintenance',
            value: m.maintenance,
            Icon: Wrench,
            iconTone: 'text-amber-400 bg-amber-500/12 border-amber-500/25',
            onClick: () => onFilterStatus('UNDER_MAINTENANCE'),
          },
          {
            label: 'Offline',
            value: m.offline,
            Icon: Power,
            iconTone: 'text-rose-400 bg-rose-500/12 border-rose-500/25',
            onClick: () => onFilterStatus('OFFLINE'),
          },
        ].map(({ label, value, Icon, iconTone, onClick }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className="flex items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 text-left transition-colors hover:border-[var(--accent-border)]"
          >
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border',
                iconTone
              )}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[var(--text-muted)]">{label}</p>
              <p className="font-mono text-2xl font-bold leading-tight text-[var(--text-primary)] tabular-nums">
                {value}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Row 2: Fleet Readiness Donut + Segmented Distribution Strip matching reference */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 lg:col-span-5">
          <div className="relative h-24 w-24 shrink-0">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="var(--bg-surface-muted)"
                strokeWidth="9"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums">
                {readyPct}%
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Fleet Readiness</h2>
              <Tooltip
                content={
                  <span>
                    Formula:{' '}
                    <code className="font-mono text-[var(--accent)]">
                      ((Operational + Standby) / Total) × 100
                    </code>
                    <br />({m.operational} + {m.standby}) / {m.total} = {readyPct}%
                  </span>
                }
              >
                <button
                  type="button"
                  aria-label="Readiness formula details"
                  className="text-[var(--text-muted)] hover:text-[var(--accent)]"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </Tooltip>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {m.operational + m.standby} of {m.total} equipment ready
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-[var(--accent)]">
              ({m.operational} Op + {m.standby} Stby) / {m.total}
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Fleet Status Distribution
            </h2>
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              {m.total} assets
            </span>
          </div>

          {/* Horizontal segmented bar */}
          <div className="mt-3 flex h-3.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
            {m.total > 0 && (
              <>
                {m.operational > 0 && (
                  <div
                    className="h-full bg-emerald-400 transition-all duration-300"
                    style={{ width: `${(m.operational / m.total) * 100}%` }}
                  />
                )}
                {m.standby > 0 && (
                  <div
                    className="h-full bg-cyan-400 transition-all duration-300"
                    style={{ width: `${(m.standby / m.total) * 100}%` }}
                  />
                )}
                {m.maintenance > 0 && (
                  <div
                    className="h-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${(m.maintenance / m.total) * 100}%` }}
                  />
                )}
                {m.offline > 0 && (
                  <div
                    className="h-full bg-rose-400 transition-all duration-300"
                    style={{ width: `${(m.offline / m.total) * 100}%` }}
                  />
                )}
              </>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
            <button
              type="button"
              onClick={() => onFilterStatus('OPERATIONAL')}
              className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              Operational <span className="font-mono font-semibold text-[var(--text-primary)]">{m.operational}</span>{' '}
              <span className="text-[var(--text-muted)]">({opPct}%)</span>
            </button>
            <button
              type="button"
              onClick={() => onFilterStatus('STANDBY')}
              className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
              Standby <span className="font-mono font-semibold text-[var(--text-primary)]">{m.standby}</span>{' '}
              <span className="text-[var(--text-muted)]">({standbyPct}%)</span>
            </button>
            <button
              type="button"
              onClick={() => onFilterStatus('UNDER_MAINTENANCE')}
              className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              Maintenance <span className="font-mono font-semibold text-[var(--text-primary)]">{m.maintenance}</span>{' '}
              <span className="text-[var(--text-muted)]">({maintPct}%)</span>
            </button>
            <button
              type="button"
              onClick={() => onFilterStatus('OFFLINE')}
              className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              Offline <span className="font-mono font-semibold text-[var(--text-primary)]">{m.offline}</span>{' '}
              <span className="text-[var(--text-muted)]">({offPct}%)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 3: Central Equipment Table matching reference */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:flex-row sm:items-center">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Equipment <span className="font-mono text-[var(--text-muted)]">({equipment.length})</span>
          </h2>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search equipment (e.g., ROV-001)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <Button variant="secondary" size="sm" onClick={() => onNavigate('equipment')}>
              View all
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[11px] font-medium text-[var(--text-muted)]">
              <tr>
                <th className="px-3.5 py-2.5">Equipment</th>
                <th className="hidden px-3 py-2.5 sm:table-cell">Type</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="hidden px-3 py-2.5 md:table-cell">Location</th>
                <th className="hidden px-3 py-2.5 2xl:table-cell">Last updated</th>
                <th className="px-3.5 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredTableItems.map((item) => {
                const meta = STATUS_META[item.status];
                return (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-[var(--bg-surface-muted)]/60"
                  >
                    <td className="px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => onInspectEquipment(item)}
                        className="flex items-center gap-2.5 text-left"
                      >
                        <EquipmentTypeIcon type={item.type} size="sm" />
                        <div className="min-w-0">
                          <span className="block font-mono text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]">
                            {item.code}
                          </span>
                          <span className="block max-w-[145px] truncate text-[11px] text-[var(--text-muted)]">
                            {item.name}
                          </span>
                        </div>
                      </button>
                    </td>
                    <td className="hidden px-3 py-2.5 text-[var(--text-secondary)] sm:table-cell whitespace-nowrap">
                      <span className="block max-w-[125px] truncate">{item.type}</span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <select
                        aria-label={`Status for ${item.code}`}
                        value={item.status}
                        disabled={pendingStatusId === item.id}
                        onChange={(e) => handleStatus(item, e.target.value as EquipmentStatus)}
                        className={cn(
                          'cursor-pointer rounded-full border px-2 py-0.5 text-[11px] font-medium focus:outline-none',
                          meta.bgClass,
                          meta.borderClass,
                          meta.textClass
                        )}
                      >
                        {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                            {STATUS_META[opt].shortLabel}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="hidden px-3 py-2.5 text-[var(--text-secondary)] md:table-cell">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                        <span className="max-w-[140px] truncate">{item.location}</span>
                      </span>
                    </td>
                    <td className="hidden px-3 py-2.5 font-mono text-[11px] text-[var(--text-muted)] 2xl:table-cell whitespace-nowrap tabular-nums">
                      {new Date(item.updatedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                      ,{' '}
                      {new Date(item.updatedAt).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                      })}
                    </td>
                    <td className="relative px-3.5 py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setOpenMenuId(openMenuId === item.id ? null : item.id)}
                        className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                        aria-label={`Actions for ${item.code}`}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>

                      {openMenuId === item.id && (
                        <div className="absolute right-4 top-10 z-20 w-36 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1 text-left shadow-xl">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onInspectEquipment(item);
                            }}
                            className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                          >
                            <Eye className="h-3.5 w-3.5 text-[var(--accent)]" /> Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onEditEquipment(item);
                            }}
                            className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onDeleteEquipment(item);
                            }}
                            className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-rose-400 hover:bg-rose-500/12"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 4: Compact Recent Events Feed matching reference */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[var(--text-muted)]" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Recent events</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('activity')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            View all activity
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <ul className="divide-y divide-[var(--border-subtle)]">
          {activity.slice(0, 4).map((ev) => {
            const dot =
              ev.action === 'CREATED'
                ? 'bg-emerald-400'
                : ev.action === 'DELETED'
                  ? 'bg-rose-400'
                  : ev.action === 'STATUS_CHANGED'
                    ? 'bg-amber-400'
                    : 'bg-cyan-400';

            return (
              <li
                key={ev.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-xs"
              >
                <span className={cn('h-2 w-2 shrink-0 rounded-full', dot)} />
                <span className="w-32 shrink-0 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                  {new Date(ev.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                  ,{' '}
                  {new Date(ev.createdAt).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  })}
                </span>
                <span className="w-20 shrink-0 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                  {ev.equipmentCode}
                </span>
                <span className="min-w-0 flex-1 truncate text-[var(--text-secondary)]">
                  {ev.summary}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
