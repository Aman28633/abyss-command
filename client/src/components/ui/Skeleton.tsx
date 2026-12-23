import { cn } from '../../utils/format';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-md bg-[#112238]/80',
        className
      )}
    />
  );
}
