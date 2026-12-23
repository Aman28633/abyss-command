import { Equipment, EquipmentStatus } from '../types';

export const STATUS_META: Record<
  EquipmentStatus,
  {
    label: string;
    shortLabel: string;
    textClass: string;
    bgClass: string;
    borderClass: string;
    dotClass: string;
    barClass: string;
  }
> = {
  OPERATIONAL: {
    label: 'Operational',
    shortLabel: 'Operational',
    textClass: 'text-emerald-300',
    bgClass: 'bg-emerald-500/12',
    borderClass: 'border-emerald-500/30',
    dotClass: 'bg-emerald-400',
    barClass: 'bg-emerald-400',
  },
  STANDBY: {
    label: 'Standby',
    shortLabel: 'Standby',
    textClass: 'text-cyan-300',
    bgClass: 'bg-cyan-500/12',
    borderClass: 'border-cyan-500/30',
    dotClass: 'bg-cyan-400',
    barClass: 'bg-cyan-400',
  },
  UNDER_MAINTENANCE: {
    label: 'Under Maintenance',
    shortLabel: 'Maintenance',
    textClass: 'text-amber-300',
    bgClass: 'bg-amber-500/12',
    borderClass: 'border-amber-500/30',
    dotClass: 'bg-amber-400',
    barClass: 'bg-amber-400',
  },
  OFFLINE: {
    label: 'Offline',
    shortLabel: 'Offline',
    textClass: 'text-rose-300',
    bgClass: 'bg-rose-500/12',
    borderClass: 'border-rose-500/30',
    dotClass: 'bg-rose-400',
    barClass: 'bg-rose-400',
  },
};

export const EQUIPMENT_STATUS_OPTIONS: EquipmentStatus[] = [
  'OPERATIONAL',
  'STANDBY',
  'UNDER_MAINTENANCE',
  'OFFLINE',
];

export const EQUIPMENT_TYPE_SUGGESTIONS = [
  'Underwater ROV',
  'Thruster System',
  'Sonar System',
  'Camera System',
  'Tether Management System',
  'Navigation Sensor',
  'Communication Module',
  'Power & Battery Module',
  'Manipulator Arm',
];

export function computeReadiness(items: Equipment[]) {
  const total = items.length;
  const operational = items.filter((i) => i.status === 'OPERATIONAL').length;
  const standby = items.filter((i) => i.status === 'STANDBY').length;
  const maintenance = items.filter((i) => i.status === 'UNDER_MAINTENANCE').length;
  const offline = items.filter((i) => i.status === 'OFFLINE').length;
  const readinessIndex = total > 0 ? Math.round(((operational + standby) / total) * 100) : 0;

  return {
    total,
    operational,
    standby,
    maintenance,
    offline,
    readinessIndex,
  };
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not recorded';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateInputValue(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function formatTimestamp(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatRelativeTime(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 5) return 'Just now';
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
