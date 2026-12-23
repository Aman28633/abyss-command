export type UserRole = 'ADMIN' | 'OPERATOR' | 'ENGINEER';

export type EquipmentStatus =
  | 'OPERATIONAL'
  | 'STANDBY'
  | 'UNDER_MAINTENANCE'
  | 'OFFLINE';

export type ActivityAction =
  | 'CREATED'
  | 'UPDATED'
  | 'STATUS_CHANGED'
  | 'DELETED';

export type ConnectionState = 'connected' | 'reconnecting' | 'disconnected';

export type PageRoute =
  | 'dashboard'
  | 'equipment'
  | 'activity'
  | 'missions'
  | 'settings';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface Equipment {
  id: string;
  name: string;
  code: string;
  type: string;
  status: EquipmentStatus;
  location: string;
  description: string;
  lastMaintenanceDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EquipmentInput {
  name: string;
  code: string;
  type: string;
  status: EquipmentStatus;
  location: string;
  description?: string;
  lastMaintenanceDate?: string | null;
}

export interface EquipmentStatusHistory {
  id: string;
  equipmentId: string;
  previousStatus: EquipmentStatus | null;
  newStatus: EquipmentStatus;
  note: string;
  changedByName: string;
  changedById: string | null;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  action: ActivityAction;
  equipmentId: string | null;
  equipmentCode: string;
  equipmentName: string;
  summary: string;
  details: Record<string, unknown> | null;
  userId: string | null;
  userName: string;
  createdAt: string;
}

export interface DashboardSummary {
  totalEquipment: number;
  operationalCount: number;
  standbyCount: number;
  maintenanceCount: number;
  offlineCount: number;
  readinessIndex: number;
  readinessFormula: string;
  statusDistribution: { status: EquipmentStatus; count: number }[];
  attentionItems: Equipment[];
  recentActivity: ActivityLog[];
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
    details?: Array<{ field?: string; path?: string; message: string }>;
  };
}
