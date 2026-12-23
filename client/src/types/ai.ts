import { EquipmentStatus } from './index';

export interface AiProviderStatus {
  configured: boolean;
  provider: 'gemini' | 'openai' | 'none';
  model: string | null;
  message: string;
}

export interface AiEquipmentRef {
  id: string;
  code: string;
  name: string;
  status: EquipmentStatus;
  type: string;
  location: string;
}

export interface PendingAiAction {
  actionId: string;
  actionType: 'CREATE' | 'UPDATE' | 'DELETE';
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
  userId: string;
  targetEquipmentId: string | null;
  targetLabel: string;
  previousValues: Record<string, unknown> | null;
  proposedValues: Record<string, unknown>;
  potentialImpact: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  provider?: string;
  toolsUsed?: string[];
  equipmentRefs?: AiEquipmentRef[];
  pendingActions?: PendingAiAction[];
  error?: boolean;
}
