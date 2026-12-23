import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Download,
  X,
  ArrowUpDown,
  Pencil,
  Trash2,
  Eye,
  Boxes,
} from 'lucide-react';
import { useFleet } from '../context/FleetContext';
import { Equipment, EquipmentStatus } from '../types';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import {
  EQUIPMENT_STATUS_OPTIONS,
  STATUS_META,
  cn,
  formatDate,
} from '../utils/format';
import { exportEquipmentToCsv } from '../utils/csv';
import { useToast } from '../context/ToastContext';

type SortField = 'code' | 'name' | 'type' | 'status' | 'location' | 'lastMaintenanceDate' | 'updatedAt';

export function EquipmentPage({
  statusFilter,
  onStatusFilterChange,
  onOpenCreate,
  onInspect,
  onEdit,
  onDelete,
  onQuickStatusChange,
}: {
  statusFilter: EquipmentStatus | 'ALL';
  onStatusFilterChange: (status: EquipmentStatus | 'ALL') => void;
  onOpenCreate: () => void;
  onInspect: (item: Equipment) => void;
  onEdit: (item: Equipment) => void;
  onDelete: (item: Equipment) => void;
  onQuickStatusChange: (item: Equipment, status: EquipmentStatus) => Promise<void>;
}) {
  const { equipment, loading, error, refreshAll } = useFleet();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<SortField>('updatedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null);

  const uniqueTypes = useMemo(() => {
    const types = Array.from(new Set(equipment.map((item) => item.type)));
    return types.sort((a, b) => a.localeCompare(b));
  }, [equipment]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = equipment.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const aVal = a[sortField] ?? '';
      const bVal = b[sortField] ?? '';
      const cmp = String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [equipment, search, statusFilter, typeFilter, sortField, sortOrder]);

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'ALL' || typeFilter !== 'ALL';

  const clearFilters = () => {
    setSearch('');
    setTypeFilter('ALL');
    onStatusFilterChange('ALL');
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const handleExportCsv = () => {
    exportEquipmentToCsv(filteredItems);
    showToast({
      type: 'success',
      title: 'CSV exported',
      description: `Downloaded ${filteredItems.length} equipment record(s).`,
    });
  };

  const handleInlineStatus = async (item: Equipment, status: EquipmentStatus) => {
    if (item.status === status) return;
    setPendingStatusId(item.id);
    try {
      await onQuickStatusChange(item, status);
    } finally {
      setPendingStatusId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-cyan-400/90">
            Central Fleet Registry
          </p>
          <p className="mt-0.5 text-sm text-slate-400">
            Showing <span className="font-mono text-white">{filteredItems.length}</span> of{' '}
            <span className="font-mono text-white">{equipment.length}</span> assets
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCsv}
            disabled={filteredItems.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button size="sm" onClick={onOpenCreate}>
            <Plus className="h-3.5 w-3.5" />
            Add Equipment
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-[#162a45] bg-[#0a1424] p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, code, type, or location…"
              aria-label="Search equipment"
              className="w-full rounded-lg border border-[#1f395c] bg-[#07101d] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value as EquipmentStatus | 'ALL')}
              aria-label="Filter by status"
              className="w-full rounded-lg border border-[#1f395c] bg-[#07101d] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              {EQUIPMENT_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {STATUS_META[status].label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by type"
              className="w-full rounded-lg border border-[#1f395c] bg-[#07101d] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              <option value="ALL">All Equipment Types</option>
              {uniqueTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center md:col-span-1 md:justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="w-full md:w-auto"
              title="Clear all filters"
            >
              <X className="h-3.5 w-3.5" />
              <span className="md:hidden">Clear</span>
            </Button>
          </div>
        </div>

        {/* Status filter pills */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(['ALL', ...EQUIPMENT_STATUS_OPTIONS] as const).map((st) => {
            const active = statusFilter === st;
            const count =
              st === 'ALL'
                ? equipment.length
                : equipment.filter((i) => i.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => onStatusFilterChange(st)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200'
                    : 'border-[#1a2f4d] bg-[#07101d] text-slate-400 hover:border-[#2c4e7a] hover:text-slate-200'
                )}
              >
                {st === 'ALL' ? 'All' : STATUS_META[st].shortLabel}
                <span className="font-mono text-[10px] opacity-80">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-2.5">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-6 text-sm text-rose-200">
          <p className="font-semibold">Failed to load equipment inventory</p>
          <p className="mt-1 text-xs">{error}</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={refreshAll}>
            Retry
          </Button>
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title={hasActiveFilters ? 'No matching equipment found' : 'Fleet inventory is empty'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search query or clearing the active status/type filters.'
              : 'Register your first underwater ROV, thruster, sonar, or sensor to start tracking readiness.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button size="sm" onClick={onOpenCreate}>
                <Plus className="h-3.5 w-3.5" />
                Add Equipment
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#162a45] bg-[#0a1424]">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#162a45] bg-[#07101d] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  {(
                    [
                      ['code', 'Code'],
                      ['name', 'Equipment'],
                      ['type', 'Type'],
                      ['status', 'Status'],
                      ['location', 'Location'],
                      ['lastMaintenanceDate', 'Last Maintenance'],
                    ] as Array<[SortField, string]>
                  ).map(([field, label]) => (
                    <th key={field} className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort(field)}
                        className="inline-flex items-center gap-1 transition-colors hover:text-cyan-300"
                      >
                        {label}
                        <ArrowUpDown
                          className={cn(
                            'h-3 w-3',
                            sortField === field ? 'text-cyan-400' : 'text-slate-600'
                          )}
                        />
                      </button>
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#12233b]">
                {filteredItems.map((item) => {
                  const meta = STATUS_META[item.status];
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-[#0e1c30]/75"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-cyan-300 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onInspect(item)}
                          className="hover:underline"
                        >
                          {item.code}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onInspect(item)}
                          className="text-left font-medium text-white hover:text-cyan-200"
                        >
                          {item.name}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300 whitespace-nowrap">
                        {item.type}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <select
                          aria-label={`Change status for ${item.name}`}
                          value={item.status}
                          disabled={pendingStatusId === item.id}
                          onChange={(e) =>
                            handleInlineStatus(item, e.target.value as EquipmentStatus)
                          }
                          className={cn(
                            'cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-400/50 disabled:opacity-60',
                            meta.bgClass,
                            meta.borderClass,
                            meta.textClass
                          )}
                        >
                          {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                            <option
                              key={opt}
                              value={opt}
                              className="bg-[#0a1424] text-slate-100"
                            >
                              {STATUS_META[opt].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">{item.location}</td>
                      <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap tabular-nums">
                        {formatDate(item.lastMaintenanceDate)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onInspect(item)}
                            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-[#162a45] hover:text-cyan-300"
                            title="Inspect equipment"
                            aria-label={`Inspect ${item.name}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-[#162a45] hover:text-white"
                            title="Edit equipment"
                            aria-label={`Edit ${item.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(item)}
                            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                            title="Delete equipment"
                            aria-label={`Delete ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-[#14253d] md:hidden">
            {filteredItems.map((item) => {
              const meta = STATUS_META[item.status];
              return (
                <div key={item.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] font-semibold text-cyan-300">
                        {item.code}
                      </span>
                      <h3 className="truncate text-sm font-semibold text-white">{item.name}</h3>
                      <p className="text-xs text-slate-400">{item.type}</p>
                    </div>
                    <select
                      aria-label={`Status for ${item.name}`}
                      value={item.status}
                      disabled={pendingStatusId === item.id}
                      onChange={(e) =>
                        handleInlineStatus(item, e.target.value as EquipmentStatus)
                      }
                      className={cn(
                        'shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium focus:outline-none',
                        meta.bgClass,
                        meta.borderClass,
                        meta.textClass
                      )}
                    >
                      {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-[#0a1424] text-slate-100">
                          {STATUS_META[opt].shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="truncate">{item.location}</span>
                    <span className="shrink-0 tabular-nums">{formatDate(item.lastMaintenanceDate)}</span>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Button variant="secondary" size="sm" className="flex-1" onClick={() => onInspect(item)}>
                      Inspect
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => onEdit(item)} aria-label={`Edit ${item.name}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => onDelete(item)} aria-label={`Delete ${item.name}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
