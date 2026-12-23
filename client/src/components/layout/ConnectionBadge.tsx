import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { ConnectionState } from '../../types';
import { cn, formatTimestamp } from '../../utils/format';

export function ConnectionBadge({
  state,
  lastSyncedAt,
  compact = false,
}: {
  state: ConnectionState;
  lastSyncedAt: Date | null;
  compact?: boolean;
}) {
  const config = {
    connected: {
      label: 'Live',
      dot: 'bg-emerald-400 animate-subtle-pulse',
      border: 'border-emerald-500/30',
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-300',
      Icon: Wifi,
    },
    reconnecting: {
      label: 'Reconnecting',
      dot: 'bg-amber-400 animate-subtle-pulse',
      border: 'border-amber-500/30',
      bg: 'bg-amber-500/10',
      text: 'text-amber-300',
      Icon: RefreshCw,
    },
    disconnected: {
      label: 'Disconnected',
      dot: 'bg-rose-400',
      border: 'border-rose-500/30',
      bg: 'bg-rose-500/10',
      text: 'text-rose-300',
      Icon: WifiOff,
    },
  }[state];

  const Icon = config.Icon;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs',
        config.border,
        config.bg,
        config.text
      )}
      title={
        lastSyncedAt
          ? `WebSocket ${config.label.toLowerCase()} · Last sync at ${formatTimestamp(lastSyncedAt)}`
          : `WebSocket ${config.label.toLowerCase()}`
      }
    >
      <span className={cn('h-2 w-2 rounded-full shrink-0', config.dot)} />
      <Icon className={cn('h-3.5 w-3.5 shrink-0', state === 'reconnecting' && 'animate-spin')} />
      <span className="font-medium whitespace-nowrap">{config.label}</span>
      {!compact && lastSyncedAt && (
        <span className="hidden border-l border-white/15 pl-2 font-mono text-[11px] text-slate-300/85 tabular-nums sm:inline">
          {formatTimestamp(lastSyncedAt)}
        </span>
      )}
    </div>
  );
}
