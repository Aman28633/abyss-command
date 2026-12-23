import { getStoredToken } from './api';
import { AiEquipmentRef, AiProviderStatus, PendingAiAction } from '../types/ai';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) || '/api';

export async function fetchAiStatus(): Promise<AiProviderStatus> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/ai/status`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || 'Unable to check AI Navigator status');
  }
  return json.data as AiProviderStatus;
}

export async function streamAiChat(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  onDelta: (chunk: string) => void;
  signal?: AbortSignal;
}): Promise<{
  provider: string;
  model: string | null;
  configured: boolean;
  toolsUsed: string[];
  equipmentRefs: AiEquipmentRef[];
  pendingActions: PendingAiAction[];
}> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/ai/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      message: params.message,
      history: params.history,
    }),
    signal: params.signal,
  });

  if (!res.ok || !res.body) {
    let msg = `Request failed (${res.status})`;
    try {
      const errJson = await res.json();
      msg = errJson.error?.message || msg;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let meta: {
    provider: string;
    model: string | null;
    configured: boolean;
    toolsUsed: string[];
    equipmentRefs: AiEquipmentRef[];
    pendingActions: PendingAiAction[];
  } = {
    provider: 'local-grounded',
    model: null,
    configured: false,
    toolsUsed: [],
    equipmentRefs: [],
    pendingActions: [],
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const block of events) {
      const lines = block.split('\n');
      let eventType = 'message';
      let dataStr = '';
      for (const line of lines) {
        if (line.startsWith('event:')) eventType = line.slice(6).trim();
        if (line.startsWith('data:')) dataStr += line.slice(5).trim();
      }
      if (!dataStr) continue;
      try {
        const parsed = JSON.parse(dataStr);
        if (eventType === 'delta' && typeof parsed.text === 'string') {
          params.onDelta(parsed.text);
        } else if (eventType === 'done') {
          meta = parsed;
        }
      } catch {
        // skip malformed chunk
      }
    }
  }

  return meta;
}

export async function confirmAiAction(actionId: string): Promise<{ action: PendingAiAction }> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/ai/actions/${encodeURIComponent(actionId)}/confirm`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || 'Failed to confirm action');
  }
  return json.data;
}

export async function cancelAiAction(actionId: string): Promise<{ action: PendingAiAction }> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/ai/actions/${encodeURIComponent(actionId)}/cancel`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || 'Failed to cancel action');
  }
  return json.data;
}
