import {
  Anchor,
  Radio,
  Eye,
  Camera,
  Cable,
  Compass,
  Wifi,
  Cpu,
} from 'lucide-react';
import { cn } from '../../utils/format';

export function EquipmentTypeIcon({
  type,
  size = 'md',
}: {
  type: string;
  size?: 'sm' | 'md';
}) {
  const lower = type.toLowerCase();
  let Icon = Cpu;
  let tone = 'text-cyan-400 bg-cyan-500/12 border-cyan-500/25';

  if (lower.includes('rov')) {
    Icon = Anchor;
    tone = 'text-amber-400 bg-amber-500/12 border-amber-500/25';
  } else if (lower.includes('sonar')) {
    Icon = Radio;
    tone = 'text-sky-400 bg-sky-500/12 border-sky-500/25';
  } else if (lower.includes('camera')) {
    Icon = Camera;
    tone = 'text-teal-400 bg-teal-500/12 border-teal-500/25';
  } else if (lower.includes('thruster')) {
    Icon = Eye;
    tone = 'text-indigo-400 bg-indigo-500/12 border-indigo-500/25';
  } else if (lower.includes('tether')) {
    Icon = Cable;
    tone = 'text-yellow-400 bg-yellow-500/12 border-yellow-500/25';
  } else if (lower.includes('nav') || lower.includes('dvl') || lower.includes('usbl')) {
    Icon = Compass;
    tone = 'text-emerald-400 bg-emerald-500/12 border-emerald-500/25';
  } else if (lower.includes('comm') || lower.includes('modem') || lower.includes('rf')) {
    Icon = Wifi;
    tone = 'text-cyan-400 bg-cyan-500/12 border-cyan-500/25';
  }

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg border',
        size === 'sm' ? 'h-7 w-7' : 'h-9 w-9',
        tone
      )}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
    </span>
  );
}
