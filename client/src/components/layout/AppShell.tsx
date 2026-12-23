import React, { useState } from 'react';
import {
  LayoutGrid,
  Boxes,
  Compass,
  Activity,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { PageRoute } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useFleet } from '../../context/FleetContext';
import { AbyssLogo } from '../ui/AbyssLogo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Button } from '../ui/Button';
import { DockedAbyssNavigator } from '../navigator/AbyssNavigator';
import { cn, formatTimestamp } from '../../utils/format';

const NAV_ITEMS: Array<{
  id: PageRoute;
  label: string;
  breadcrumb: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    label: 'Overview',
    breadcrumb: 'Equipment overview',
    title: 'Equipment overview',
    subtitle: 'Track, maintain, and prepare underwater robotics equipment for missions.',
    icon: LayoutGrid,
  },
  {
    id: 'equipment',
    label: 'Equipment',
    breadcrumb: 'Fleet inventory',
    title: 'Equipment',
    subtitle: 'Inventory of underwater robotics and support equipment.',
    icon: Boxes,
  },
  {
    id: 'missions',
    label: 'Mission readiness',
    breadcrumb: 'Checklist',
    title: 'Mission readiness',
    subtitle: 'Select equipment and check operational readiness for the planned mission.',
    icon: Compass,
  },
  {
    id: 'activity',
    label: 'Activity',
    breadcrumb: 'Audit timeline',
    title: 'Activity',
    subtitle: 'Timeline of equipment events, status changes, and key actions.',
    icon: Activity,
  },
  {
    id: 'settings',
    label: 'Settings',
    breadcrumb: 'Account & theme',
    title: 'Settings',
    subtitle: 'Manage operator session, appearance, and live connection diagnostics.',
    icon: Settings,
  },
];

export function AppShell({
  activePage,
  onNavigate,
  onOpenNavigator,
  onOpenCreate,
  onInspectById,
  children,
}: {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  onOpenNavigator: () => void;
  onOpenCreate: () => void;
  onInspectById: (id: string) => void;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { connectionState, lastSyncedAt } = useFleet();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentMeta = NAV_ITEMS.find((i) => i.id === activePage) ?? NAV_ITEMS[0];

  const handleNavigate = (page: PageRoute) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const initials = (user?.name || 'OP')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const liveDotColor =
    connectionState === 'connected'
      ? 'bg-emerald-400 animate-subtle-pulse'
      : connectionState === 'reconnecting'
        ? 'bg-amber-400 animate-subtle-pulse'
        : 'bg-rose-400';

  const liveLabel =
    connectionState === 'connected'
      ? 'Live connected'
      : connectionState === 'reconnecting'
        ? 'Reconnecting'
        : 'Disconnected';

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)]">
      {/* Brand mark matching reference */}
      <div className="flex h-20 items-center gap-3 px-5">
        <AbyssLogo className="h-9 w-9 shrink-0" />
        <div className="leading-none">
          <div className="text-base font-bold tracking-[0.06em] text-[var(--text-primary)]">
            ABYSS
          </div>
          <div className="text-[11px] font-semibold tracking-[0.14em] text-[var(--text-secondary)]">
            COMMAND
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors',
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
              )}
              aria-current={active ? 'page' : undefined}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                )}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile Card matching reference */}
      <div className="border-t border-[var(--border-subtle)] p-3">
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {user?.name}
            </p>
            <p className="truncate text-[10px] text-[var(--text-muted)]">
              {user?.role === 'ADMIN'
                ? 'Administrator'
                : user?.role === 'ENGINEER'
                  ? 'R&D Engineer'
                  : 'System Operator'}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-rose-500/12 hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Left sidebar (desktop) */}
      <aside className="hidden w-[220px] shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over nav */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 h-full w-64 max-w-[82vw]">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-5 rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)]"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Center workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="mt-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <span>{currentMeta.label}</span>
                  <ChevronRight className="h-3 w-3" />
                  <span className="text-[var(--text-secondary)]">{currentMeta.breadcrumb}</span>
                </div>
                <h1 className="truncate text-lg font-semibold tracking-tight text-[var(--text-primary)] sm:text-xl">
                  {currentMeta.title}
                </h1>
                <p className="hidden text-xs text-[var(--text-muted)] sm:block">
                  {currentMeta.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5 self-center">
              <ThemeToggle compact />

              <div
                className="hidden items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs md:inline-flex"
                title={lastSyncedAt ? `Last synced ${formatTimestamp(lastSyncedAt)}` : liveLabel}
              >
                <span className={cn('h-2 w-2 rounded-full', liveDotColor)} />
                <span className="font-medium text-[var(--text-primary)]">{liveLabel}</span>
              </div>

              <button
                type="button"
                onClick={onOpenNavigator}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 text-xs font-semibold text-[var(--accent)] xl:hidden"
                aria-label="Open ABYSS Navigator"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Navigator</span>
              </button>

              <Button size="sm" onClick={onOpenCreate}>
                <Plus className="h-3.5 w-3.5" />
                Add equipment
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-5">
          <div className="mx-auto max-w-[1200px]">{children}</div>
        </main>
      </div>

      {/* Right persistent ABYSS Navigator AI rail on desktop */}
      <DockedAbyssNavigator onInspectById={onInspectById} />
    </div>
  );
}
