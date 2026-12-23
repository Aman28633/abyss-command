import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronRight,
  Wrench,
  User as UserIcon,
} from 'lucide-react';
import {
  cancelAiAction,
  confirmAiAction,
  fetchAiStatus,
  streamAiChat,
} from '../../services/ai';
import { AiProviderStatus, ChatMessage, PendingAiAction } from '../../types/ai';
import { StatusBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { MarkdownContent } from './MarkdownContent';
import { cn, formatTimestamp } from '../../utils/format';
import { useToast } from '../../context/ToastContext';

const SUGGESTED_QUESTIONS = [
  'What needs attention before the next mission?',
  'What is our current fleet readiness?',
  'Generate an operational inventory report',
  'Set SON-202 to operational',
];

function NavigatorPanelBody({
  onClose,
  onInspectById,
  showCloseButton = false,
}: {
  onClose?: () => void;
  onInspectById: (id: string) => void;
  showCloseButton?: boolean;
}) {
  const { showToast } = useToast();
  const [providerStatus, setProviderStatus] = useState<AiProviderStatus | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [handlingActionId, setHandlingActionId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    fetchAiStatus()
      .then(setProviderStatus)
      .catch(() =>
        setProviderStatus({
          configured: false,
          provider: 'none',
          model: null,
          message: 'Unable to reach AI Navigator status endpoint.',
        })
      );
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streaming]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const assistantId = `a-${Date.now()}`;
    const placeholderMsg: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
    };

    const history = messages
      .filter((m) => !m.error && m.content.trim().length > 0)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg, placeholderMsg]);
    setInput('');
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const meta = await streamAiChat({
        message: trimmed,
        history,
        signal: controller.signal,
        onDelta: (chunk) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + chunk } : m))
          );
        },
      });

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                provider: meta.provider,
                toolsUsed: meta.toolsUsed,
                equipmentRefs: meta.equipmentRefs,
                pendingActions: meta.pendingActions,
              }
            : m
        )
      );
    } catch (err) {
      if (controller.signal.aborted) return;
      const errMsg = err instanceof Error ? err.message : 'Unable to reach ABYSS Navigator';
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, content: errMsg, error: true } : m))
      );
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleNewConversation = () => {
    abortRef.current?.abort();
    setMessages([]);
    setStreaming(false);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      showToast({ type: 'error', title: 'Clipboard unavailable' });
    }
  };

  const updateActionStatus = (actionId: string, nextStatus: PendingAiAction['status']) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.pendingActions
          ? {
              ...m,
              pendingActions: m.pendingActions.map((a) =>
                a.actionId === actionId ? { ...a, status: nextStatus } : a
              ),
            }
          : m
      )
    );
  };

  const handleConfirm = async (action: PendingAiAction) => {
    setHandlingActionId(action.actionId);
    try {
      await confirmAiAction(action.actionId);
      updateActionStatus(action.actionId, 'CONFIRMED');
      showToast({
        type: 'success',
        title: `Action confirmed: ${action.actionType}`,
        description: `${action.targetLabel} updated in PostgreSQL and broadcast live.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Confirmation failed',
        description: err instanceof Error ? err.message : 'Could not execute action',
      });
    } finally {
      setHandlingActionId(null);
    }
  };

  const handleCancel = async (action: PendingAiAction) => {
    setHandlingActionId(action.actionId);
    try {
      await cancelAiAction(action.actionId);
      updateActionStatus(action.actionId, 'CANCELLED');
      showToast({
        type: 'info',
        title: 'Proposed action cancelled',
        description: 'No database changes were made.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Cancel failed',
        description: err instanceof Error ? err.message : 'Could not cancel action',
      });
    } finally {
      setHandlingActionId(null);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[var(--bg-sidebar)]">
      {/* Header matching reference */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--accent)]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
              ABYSS Navigator
            </h2>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              {providerStatus?.configured
                ? `AI assistant · ${providerStatus.provider}`
                : 'AI assistant for fleet operations'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleNewConversation}
            className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
            title="New conversation"
            aria-label="New conversation"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          {showCloseButton && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
              aria-label="Close ABYSS Navigator"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Chat scroll area */}
      <div className="flex-1 space-y-3.5 overflow-y-auto px-3.5 py-4">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                <Sparkles className="h-3.5 w-3.5" />
                Fleet Operations Copilot
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Ask about current equipment readiness, offline blockers, maintenance history, or
                propose status updates with explicit confirmation.
              </p>
              {providerStatus && !providerStatus.configured && (
                <p className="mt-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-1.5 text-[10px] text-[var(--text-muted)]">
                  Grounded local-tool mode (live PostgreSQL). Add{' '}
                  <code className="font-mono text-[var(--accent)]">GEMINI_API_KEY</code> or{' '}
                  <code className="font-mono text-[var(--accent)]">OPENAI_API_KEY</code> for LLM
                  mode.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Quick prompts
              </p>
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-left text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"
                >
                  <span className="leading-snug">{q}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="space-y-2">
              {msg.role === 'user' ? (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2.5">
                  <div className="flex items-start gap-2">
                    <UserIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                        {msg.content}
                      </p>
                      <span className="mt-1 block text-right font-mono text-[10px] text-[var(--text-muted)]">
                        {formatTimestamp(msg.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className={cn(
                    'rounded-xl border p-3.5',
                    msg.error
                      ? 'border-rose-500/40 bg-rose-500/10 text-xs text-rose-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                  )}
                >
                  <div className="flex items-start gap-2">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    <div className="min-w-0 flex-1">
                      {msg.content ? (
                        <MarkdownContent content={msg.content} />
                      ) : (
                        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                          Checking fleet records…
                        </div>
                      )}

                      {msg.equipmentRefs && msg.equipmentRefs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onInspectById(msg.equipmentRefs![0].id)}
                          className="mt-3 flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-slate-950"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Wrench className="h-3.5 w-3.5" />
                            Inspect equipment ({msg.equipmentRefs[0].code})
                          </span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      )}

                      {msg.content && !msg.error && (
                        <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[10px] text-[var(--text-muted)]">
                          <span className="font-mono">{formatTimestamp(msg.timestamp)}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" /> Copy
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Additional equipment reference pills */}
              {msg.equipmentRefs && msg.equipmentRefs.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {msg.equipmentRefs.slice(1, 5).map((ref) => (
                    <button
                      key={ref.id}
                      type="button"
                      onClick={() => onInspectById(ref.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[10px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-border)]"
                    >
                      <span className="font-mono font-semibold text-[var(--accent)]">
                        {ref.code}
                      </span>
                      <StatusBadge status={ref.status} compact />
                    </button>
                  ))}
                </div>
              )}

              {/* Confirmation Cards */}
              {msg.pendingActions?.map((action) => (
                <div
                  key={action.actionId}
                  className={cn(
                    'rounded-xl border p-3.5 text-xs',
                    action.status === 'CONFIRMED'
                      ? 'border-emerald-500/35 bg-emerald-500/10'
                      : action.status === 'CANCELLED'
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] opacity-75'
                        : 'border-amber-500/45 bg-amber-500/10'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                      {action.status === 'CONFIRMED' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : action.status === 'CANCELLED' ? (
                        <XCircle className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                      )}
                      Confirm {action.actionType.toLowerCase()}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                      {action.status}
                    </span>
                  </div>

                  <p className="mt-1 font-medium text-[var(--text-primary)]">
                    {action.targetLabel}
                  </p>

                  {action.previousValues && (
                    <div className="mt-1.5 rounded bg-black/15 px-2 py-1 font-mono text-[10px] text-[var(--text-secondary)]">
                      Prev: {JSON.stringify(action.previousValues)}
                    </div>
                  )}
                  <div className="mt-1 rounded bg-black/15 px-2 py-1 font-mono text-[10px] text-[var(--accent)]">
                    Next: {JSON.stringify(action.proposedValues)}
                  </div>

                  {action.status === 'PENDING' && (
                    <div className="mt-2.5 flex items-center gap-2">
                      <Button
                        size="sm"
                        className="flex-1"
                        disabled={handlingActionId === action.actionId}
                        onClick={() => handleConfirm(action)}
                      >
                        {handlingActionId === action.actionId ? 'Saving…' : 'Confirm'}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        disabled={handlingActionId === action.actionId}
                        onClick={() => handleCancel(action)}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {/* Bottom input bar matching reference */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-3"
      >
        <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 focus-within:border-[var(--accent)]">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask ABYSS Navigator…"
            disabled={streaming}
            className="flex-1 bg-transparent py-1 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={streaming || !input.trim()}
            aria-label="Send message"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-slate-950 transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {streaming ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * Right-docked persistent panel on desktop (xl+) and slide-over drawer on mobile/tablet.
 */
export function DockedAbyssNavigator({ onInspectById }: { onInspectById: (id: string) => void }) {
  return (
    <aside className="hidden w-[330px] shrink-0 border-l border-[var(--border-subtle)] xl:sticky xl:top-0 xl:block xl:h-screen">
      <NavigatorPanelBody onInspectById={onInspectById} />
    </aside>
  );
}

export function AbyssNavigator({
  open,
  onClose,
  onInspectById,
}: {
  open: boolean;
  onClose: () => void;
  onInspectById: (id: string) => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end xl:hidden" role="dialog" aria-label="ABYSS Navigator">
      <div className="fixed inset-0 bg-black/45 backdrop-blur-[1px]" onClick={onClose} />
      <aside className="relative z-10 h-full w-full max-w-sm border-l border-[var(--border-subtle)] shadow-2xl animate-slide-in-right">
        <NavigatorPanelBody onClose={onClose} onInspectById={onInspectById} showCloseButton />
      </aside>
    </div>
  );
}
