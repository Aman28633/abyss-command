import {
  ActivityAction,
  ActivityLog,
  ApiResponse,
  DashboardSummary,
  Equipment,
  EquipmentInput,
  EquipmentStatus,
  EquipmentStatusHistory,
  User,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) || '/api';

export const TOKEN_STORAGE_KEY = 'abyss_command_token';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Array<{ field?: string; path?: string; message: string }>;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    details?: Array<{ field?: string; path?: string; message: string }>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiError(response.status, 'Unexpected non-JSON response from server');
  }

  if (!response.ok || !payload.success) {
    throw new ApiError(
      response.status,
      payload.error?.message || `Request failed with status ${response.status}`,
      payload.error?.code || 'REQUEST_FAILED',
      payload.error?.details
    );
  }

  return payload.data;
}

export const api = {
  auth: {
    register(data: { name: string; email: string; password: string }) {
      return request<{ user: User; token: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    login(data: { email: string; password: string }) {
      return request<{ user: User; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    me() {
      return request<{ user: User }>('/auth/me');
    },
  },
  equipment: {
    list(params?: {
      search?: string;
      status?: EquipmentStatus;
      type?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    }) {
      const qs = new URLSearchParams();
      if (params?.search) qs.set('search', params.search);
      if (params?.status) qs.set('status', params.status);
      if (params?.type) qs.set('type', params.type);
      if (params?.sortBy) qs.set('sortBy', params.sortBy);
      if (params?.sortOrder) qs.set('sortOrder', params.sortOrder);
      const query = qs.toString();
      return request<Equipment[]>(`/equipment${query ? `?${query}` : ''}`);
    },
    getById(id: string) {
      return request<Equipment>(`/equipment/${encodeURIComponent(id)}`);
    },
    create(input: EquipmentInput) {
      return request<Equipment>('/equipment', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },
    update(id: string, input: Partial<EquipmentInput> & { note?: string }) {
      return request<Equipment>(`/equipment/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      });
    },
    updateStatus(id: string, status: EquipmentStatus, note = '') {
      return request<Equipment>(`/equipment/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note }),
      });
    },
    remove(id: string) {
      return request<{ id: string; code: string }>(`/equipment/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    },
    history(id: string) {
      return request<EquipmentStatusHistory[]>(`/equipment/${encodeURIComponent(id)}/history`);
    },
  },
  activity: {
    list(params?: { limit?: number; offset?: number; action?: ActivityAction }) {
      const qs = new URLSearchParams();
      if (params?.limit) qs.set('limit', String(params.limit));
      if (params?.offset) qs.set('offset', String(params.offset));
      if (params?.action) qs.set('action', params.action);
      const query = qs.toString();
      return request<{ items: ActivityLog[]; total: number; limit: number; offset: number }>(
        `/activity${query ? `?${query}` : ''}`
      );
    },
  },
  dashboard: {
    summary() {
      return request<DashboardSummary>('/dashboard/summary');
    },
  },
  health() {
    return request<{ status: string; database: string; timestamp: string }>('/health');
  },
};
