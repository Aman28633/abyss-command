import { Shield, Radio, Server, LogOut, ExternalLink, Palette } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFleet } from '../context/FleetContext';
import { ConnectionBadge } from '../components/layout/ConnectionBadge';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { Button } from '../components/ui/Button';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const { connectionState, lastSyncedAt, equipment } = useFleet();

  const apiDocsUrl = `${window.location.protocol}//${window.location.hostname}:4000/api/docs`;

  return (
    <div className="max-w-3xl space-y-6">
      <section className="rounded-xl border border-[#162a45] bg-[#0a1424] p-5">
        <div className="flex items-center gap-2 text-cyan-400">
          <Shield className="h-4 w-4" />
          <h2 className="text-sm font-semibold text-white">Operator Account</h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-lg border border-[#162a45] bg-[#07101d] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Full Name</p>
            <p className="mt-1 font-medium text-white">{user?.name}</p>
          </div>
          <div className="rounded-lg border border-[#162a45] bg-[#07101d] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Email</p>
            <p className="mt-1 font-medium text-white">{user?.email}</p>
          </div>
          <div className="rounded-lg border border-[#162a45] bg-[#07101d] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Role</p>
            <p className="mt-1 font-mono text-xs font-semibold text-cyan-300">{user?.role}</p>
          </div>
          <div className="rounded-lg border border-[#162a45] bg-[#07101d] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Tracked Assets</p>
            <p className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
              {equipment.length} records
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#162a45] bg-[#0a1424] p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-cyan-400">
            <Palette className="h-4 w-4" />
            <div>
              <h2 className="text-sm font-semibold text-white">Appearance &amp; Theme</h2>
              <p className="text-xs text-slate-400">
                Choose Light, Dark, or follow your operating system preference.
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </section>

      <section className="rounded-xl border border-[#162a45] bg-[#0a1424] p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-cyan-400">
            <Radio className="h-4 w-4" />
            <h2 className="text-sm font-semibold text-white">Live Connection Telemetry</h2>
          </div>
          <ConnectionBadge state={connectionState} lastSyncedAt={lastSyncedAt} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          Socket.IO maintains an authenticated persistent channel to broadcast PostgreSQL
          commits (<code className="font-mono text-cyan-300">equipment:created</code>,{' '}
          <code className="font-mono text-cyan-300">equipment:updated</code>,{' '}
          <code className="font-mono text-cyan-300">equipment:status-changed</code>,{' '}
          <code className="font-mono text-cyan-300">equipment:deleted</code>,{' '}
          <code className="font-mono text-cyan-300">activity:created</code>). When a drop occurs,
          the client automatically reconciles fresh records from the REST API upon reconnection.
        </p>
      </section>

      <section className="rounded-xl border border-[#162a45] bg-[#0a1424] p-5">
        <div className="flex items-center gap-2 text-cyan-400">
          <Server className="h-4 w-4" />
          <h2 className="text-sm font-semibold text-white">API Documentation & Session</h2>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href={apiDocsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#1f395c] bg-[#0e1c30] px-3.5 text-sm font-medium text-slate-100 transition-colors hover:border-cyan-500/40 hover:text-cyan-200"
          >
            Open Swagger Docs
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <Button variant="danger" onClick={logout}>
            <LogOut className="h-4 w-4" />
            Sign Out of Session
          </Button>
        </div>
      </section>
    </div>
  );
}
