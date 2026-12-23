import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AbyssLogo } from '../components/ui/AbyssLogo';
import { Button } from '../components/ui/Button';
import { ThemeToggle } from '../components/ui/ThemeToggle';

export function LoginPage({ onBack }: { onBack?: () => void }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('AbyssPassword!2026');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] lg:grid lg:grid-cols-12">
      {/* Left photorealistic underwater ROV hero matching Image 2 */}
      <div className="relative hidden overflow-hidden bg-[#06111D] lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
        <img
          src="/images/rov-hero.jpg"
          alt="Yellow underwater work-class ROV gliding over seafloor"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#040B14]/80 via-[#040B14]/25 to-[#040B14]/85" />

        <div className="relative z-10 p-10">
          <div className="flex items-center gap-3.5">
            <AbyssLogo className="h-11 w-11" />
            <div className="leading-none">
              <div className="text-xl font-bold tracking-[0.08em]" style={{ color: '#FFFFFF' }}>
                ABYSS
              </div>
              <div className="text-xs font-semibold tracking-[0.18em]" style={{ color: '#67E8F9' }}>
                COMMAND
              </div>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-base font-medium leading-snug" style={{ color: 'rgba(241, 245, 249, 0.95)' }}>
            Underwater Robotics Equipment Tracker
          </p>
        </div>

        <div className="relative z-10 p-10">
          <p className="text-xs" style={{ color: 'rgba(226, 232, 240, 0.9)' }}>
            Real-time fleet readiness, WebSocket sync, and ABYSS Navigator AI copilot for EyeROV
            R&amp;D operations.
          </p>
        </div>
      </div>

      {/* Right clean auth surface matching Image 2 */}
      <div className="flex min-h-screen flex-col justify-between p-6 sm:p-10 lg:col-span-6">
        <div className="flex items-center justify-between">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          ) : (
            <div className="flex items-center gap-2 lg:hidden">
              <AbyssLogo className="h-8 w-8" />
              <span className="text-sm font-bold tracking-wider">ABYSS COMMAND</span>
            </div>
          )}
          <ThemeToggle compact />
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-8">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {mode === 'login' ? 'Sign in to ABYSS Command' : 'Create operator account'}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Track equipment, prepare missions, and keep your underwater robotics fleet operational.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-400">
                {error}
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Meera Nair"
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@eyerov.io"
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2.5 pl-10 pr-10 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting
                ? 'Authenticating…'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </Button>
          </form>

          <div className="mt-5 text-center text-xs text-[var(--text-muted)]">
            {mode === 'login' ? (
              <>
                New operator?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className="font-semibold text-[var(--accent)] hover:underline"
                >
                  Create account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="font-semibold text-[var(--accent)] hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>

          <div className="mt-7 border-t border-[var(--border-subtle)] pt-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Quick Demo Access
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {[
                { label: 'Admin', email: 'admin@eyerov.io' },
                { label: 'Operator', email: 'operator@eyerov.io' },
                { label: 'Engineer', email: 'engineer@eyerov.io' },
              ].map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => fillDemo(demo.email)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
                >
                  {demo.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-center font-mono text-[10px] text-[var(--text-muted)]">
              Password: AbyssPassword!2026
            </p>
          </div>
        </div>

        <p className="text-center text-[11px] text-[var(--text-muted)]">
          ABYSS Command · EyeROV R&amp;D Platform
        </p>
      </div>
    </div>
  );
}
