import {
  Anchor,
  ArrowRight,
  Radio,
  Database,
  ShieldCheck,
  Sparkles,
  Boxes,
  ClipboardCheck,
  Activity,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ThemeToggle } from '../components/ui/ThemeToggle';

export function LandingPage({ onEnterAuth }: { onEnterAuth: () => void }) {
  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Anchor className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-[0.14em] text-[var(--text-primary)]">
                ABYSS COMMAND
              </div>
              <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
                EyeROV Operations Platform
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle compact />
            <Button size="sm" onClick={onEnterAuth}>
              Sign In
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent)]">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)] animate-subtle-pulse" />
            Real-Time Underwater Robotics Fleet Intelligence
          </div>

          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
            Mission readiness for every ROV, sonar, and subsea sensor.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
            Built for EyeROV&apos;s R&amp;D operations team. Track equipment availability in
            PostgreSQL, synchronize status changes across every operator tab in real time, validate
            pre-dive checklists, and query live records with ABYSS Navigator AI.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={onEnterAuth}>
              Enter Command Center
              <ArrowRight className="h-4 w-4" />
            </Button>
            <a
              href="http://localhost:4000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
            >
              View OpenAPI Docs
            </a>
          </div>
        </div>

        {/* Visual control-room preview card */}
        <div className="mt-12 lg:col-span-5 lg:mt-0">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xl shadow-black/15">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Fleet Readiness Model
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                  Live PostgreSQL Snapshot
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-subtle-pulse" />
                WebSocket Sync
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                { label: 'Status Enum', value: '4 States', sub: 'Operational · Standby · Maint · Offline' },
                { label: 'AI Copilot Tools', value: '12 Tools', sub: 'Zod-validated + confirmation gate' },
                { label: 'Auth Security', value: 'JWT + bcrypt', sub: 'REST & Socket.IO handshakes' },
                { label: 'Deployment', value: 'Docker Ready', sub: 'Postgres · Express · Vite · Nginx' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5"
                >
                  <p className="text-[11px] text-[var(--text-muted)]">{stat.label}</p>
                  <p className="mt-1 font-mono text-lg font-bold text-[var(--accent)] tabular-nums">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-snug text-[var(--text-muted)]">
                    {stat.sub}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 text-xs text-[var(--text-primary)]">
              <div className="flex items-center gap-2 font-semibold text-[var(--accent)]">
                <Sparkles className="h-3.5 w-3.5" />
                Human-in-the-Loop AI Execution
              </div>
              <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                Every AI-proposed create, status change, or delete requires explicit operator
                confirmation before touching PostgreSQL or broadcasting to connected tabs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities grid */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Operational Architecture
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              Designed for high-reliability robotics teams
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                Icon: Radio,
                title: 'Zero-Refresh Multi-Tab Sync',
                desc: 'Post-commit Socket.IO broadcasts update every operator browser instantly with automatic reconnect recovery.',
              },
              {
                Icon: Boxes,
                title: 'Unified Equipment Registry',
                desc: 'Full CRUD, inline status switching, search/filtering, sorting, status history inspector drawer, and CSV export.',
              },
              {
                Icon: ClipboardCheck,
                title: 'Mission Readiness Checks',
                desc: 'Select dive assets for upcoming operations and surface offline or maintenance blockers immediately.',
              },
              {
                Icon: Sparkles,
                title: 'ABYSS Navigator AI Copilot',
                desc: 'Configurable Gemini or OpenAI function-calling assistant with grounded local fallback and confirmation cards.',
              },
              {
                Icon: Activity,
                title: 'Immutable Activity Timeline',
                desc: 'Every creation, edit, status transition, and deletion is logged with timestamps and operator identity.',
              },
              {
                Icon: Database,
                title: 'PostgreSQL Source of Truth',
                desc: 'Transactional Prisma ORM writes with Zod validation, Helmet headers, CORS controls, and Vitest integration tests.',
              },
            ].map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--accent-border)]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-[var(--text-muted)] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
            <span>ABYSS Command — Real-Time Equipment Readiness &amp; Operational Intelligence</span>
          </div>
          <span>EyeROV R&amp;D Engineering Assessment</span>
        </div>
      </footer>
    </div>
  );
}
