import { EquipmentStatus } from '../../types';
import { STATUS_META, cn } from '../../utils/format';

export function StatusBadge({
  status,
  compact = false,
}: {
  status: EquipmentStatus;
  compact?: boolean;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap',
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs',
        meta.bgClass,
        meta.borderClass,
        meta.textClass
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}
