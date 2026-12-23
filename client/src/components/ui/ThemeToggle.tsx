import { Sun, Moon } from 'lucide-react';
import { ThemePreference, useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/format';

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, resolvedTheme, setTheme } = useTheme();

  const options: Array<{ id: ThemePreference; label: string; Icon: typeof Sun }> = [
    { id: 'light', label: 'Light', Icon: Sun },
    { id: 'dark', label: 'Dark', Icon: Moon },
  ];

  return (
    <div
      role="group"
      aria-label="Theme preference"
      className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5"
    >
      {options.map(({ id, label, Icon }) => {
        const active = theme === id || (theme === 'system' && resolvedTheme === id);
        return (
          <button
            key={id}
            type="button"
            onClick={() => setTheme(id)}
            title={`${label} theme`}
            aria-label={`${label} theme`}
            aria-pressed={active}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors',
              active
                ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {!compact && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
