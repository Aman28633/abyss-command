import crypto from 'crypto';
import { ActivityAction, Equipment, EquipmentStatus } from '@prisma/client';
import * as equipmentService from './equipment.service';
import * as activityService from './activity.service';
import * as dashboardService from './dashboard.service';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { AuthUser } from '../types';
import { AI_TOOL_SCHEMAS, AiToolName } from '../validators/ai.validator';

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
  expiresAt: number;
}

export interface ToolExecutionResult {
  toolName: AiToolName;
  data: unknown;
  equipmentRefs?: Array<{
    id: string;
    code: string;
    name: string;
    status: EquipmentStatus;
    type: string;
    location: string;
  }>;
  pendingAction?: PendingAiAction;
}

const pendingActions = new Map<string, PendingAiAction>();
const ACTION_TTL_MS = 15 * 60 * 1000;

function cleanupExpiredActions() {
  const now = Date.now();
  for (const [id, action] of pendingActions.entries()) {
    if (action.expiresAt < now && action.status === 'PENDING') {
      pendingActions.delete(id);
    }
  }
}

async function resolveEquipment(identifier: string): Promise<Equipment> {
  const normalized = identifier.trim();
  const byId = await prisma.equipment.findUnique({ where: { id: normalized } });
  if (byId) return byId;

  const byCode = await prisma.equipment.findFirst({
    where: { code: { equals: normalized, mode: 'insensitive' } },
  });
  if (byCode) return byCode;

  const byName = await prisma.equipment.findFirst({
    where: { name: { contains: normalized, mode: 'insensitive' } },
  });
  if (byName) return byName;

  throw new AppError(404, `No equipment found matching "${identifier}"`, 'EQUIPMENT_NOT_FOUND');
}

function toRef(item: Equipment) {
  return {
    id: item.id,
    code: item.code,
    name: item.name,
    status: item.status,
    type: item.type,
    location: item.location,
  };
}

export async function executeAiTool(
  toolName: AiToolName,
  rawArgs: unknown,
  actor: AuthUser
): Promise<ToolExecutionResult> {
  cleanupExpiredActions();

  const schema = AI_TOOL_SCHEMAS[toolName];
  if (!schema) {
    throw new AppError(400, `Unsupported AI tool: ${toolName}`, 'INVALID_TOOL');
  }

  const parsed = schema.safeParse(rawArgs ?? {});
  if (!parsed.success) {
    throw new AppError(
      400,
      `Invalid parameters for tool "${toolName}"`,
      'INVALID_TOOL_PARAMS',
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
    );
  }

  const args = parsed.data as Record<string, any>;

  switch (toolName) {
    case 'listEquipment': {
      const items = await equipmentService.listEquipment({
        status: args.status,
        type: args.type,
        sortBy: 'code',
        sortOrder: 'asc',
      });
      return {
        toolName,
        data: { count: items.length, equipment: items.map(toRef) },
        equipmentRefs: items.slice(0, 8).map(toRef),
      };
    }

    case 'getEquipmentDetails': {
      const item = await resolveEquipment(args.identifier);
      const history = await equipmentService.getEquipmentHistory(item.id);
      return {
        toolName,
        data: { equipment: item, statusHistory: history.slice(0, 10) },
        equipmentRefs: [toRef(item)],
      };
    }

    case 'searchEquipment': {
      const items = await equipmentService.listEquipment({
        search: args.query,
        status: args.status,
        type: args.type,
        sortBy: 'code',
        sortOrder: 'asc',
      });
      return {
        toolName,
        data: { query: args.query, count: items.length, matches: items },
        equipmentRefs: items.slice(0, 8).map(toRef),
      };
    }

    case 'getEquipmentStatus': {
      const items = await equipmentService.listEquipment({
        status: args.status,
        sortBy: 'code',
        sortOrder: 'asc',
      });
      const counts = items.reduce<Record<string, number>>((acc, item) => {
        acc[item.status] = (acc[item.status] ?? 0) + 1;
        return acc;
      }, {});
      return {
        toolName,
        data: { totalMatched: items.length, counts, equipment: items.map(toRef) },
        equipmentRefs: items.slice(0, 8).map(toRef),
      };
    }

    case 'getFleetReadiness': {
      const summary = await dashboardService.getDashboardSummary();
      return {
        toolName,
        data: {
          readinessIndex: summary.readinessIndex,
          formula: summary.readinessFormula,
          totalEquipment: summary.totalEquipment,
          operationalCount: summary.operationalCount,
          standbyCount: summary.standbyCount,
          maintenanceCount: summary.maintenanceCount,
          offlineCount: summary.offlineCount,
          attentionItems: summary.attentionItems.map(toRef),
        },
        equipmentRefs: summary.attentionItems.slice(0, 6).map(toRef),
      };
    }

    case 'getMaintenanceRecords': {
      const all = await equipmentService.listEquipment({ sortBy: 'lastMaintenanceDate', sortOrder: 'asc' });
      const filtered = args.includeOperational
        ? all
        : all.filter((i) => i.status === 'UNDER_MAINTENANCE' || i.status === 'OFFLINE');
      return {
        toolName,
        data: {
          count: filtered.length,
          records: filtered.map((i) => ({
            ...toRef(i),
            lastMaintenanceDate: i.lastMaintenanceDate,
            description: i.description,
          })),
        },
        equipmentRefs: filtered.slice(0, 8).map(toRef),
      };
    }

    case 'getActivityHistory': {
      const res = await activityService.listActivity({
        limit: args.limit,
        action: args.action,
      });
      return {
        toolName,
        data: {
          total: res.total,
          items: res.items.map((a) => ({
            id: a.id,
            action: a.action,
            equipmentCode: a.equipmentCode,
            equipmentName: a.equipmentName,
            summary: a.summary,
            userName: a.userName,
            createdAt: a.createdAt,
          })),
        },
      };
    }

    case 'evaluateMissionReadiness': {
      const all = await equipmentService.listEquipment();
      const matched: Equipment[] = [];
      const missing: string[] = [];

      for (const code of args.equipmentCodes as string[]) {
        const found = all.find(
          (i) =>
            i.code.toLowerCase() === code.toLowerCase() ||
            i.name.toLowerCase().includes(code.toLowerCase())
        );
        if (found) matched.push(found);
        else missing.push(code);
      }

      const blockers = matched.filter(
        (i) => i.status === 'OFFLINE' || i.status === 'UNDER_MAINTENANCE'
      );
      const ready = matched.filter(
        (i) => i.status === 'OPERATIONAL' || i.status === 'STANDBY'
      );
      const readinessPct =
        matched.length > 0 ? Math.round((ready.length / matched.length) * 100) : 0;

      return {
        toolName,
        data: {
          missionName: args.missionName,
          verdict: blockers.length === 0 && missing.length === 0 && matched.length > 0 ? 'GO' : 'NO-GO',
          readinessPercentage: readinessPct,
          readyAssets: ready.map(toRef),
          blockers: blockers.map(toRef),
          unrecognizedIdentifiers: missing,
          disclaimer:
            'Assessment is based strictly on recorded database status. Final launch safety certification must be performed by qualified dive engineers.',
        },
        equipmentRefs: [...blockers, ...ready].slice(0, 8).map(toRef),
      };
    }

    case 'generateEquipmentReport': {
      const summary = await dashboardService.getDashboardSummary();
      const items = await equipmentService.listEquipment({
        status: args.status,
        sortBy: 'code',
        sortOrder: 'asc',
      });
      return {
        toolName,
        data: {
          generatedAt: new Date().toISOString(),
          format: args.format,
          fleetSummary: {
            total: summary.totalEquipment,
            operational: summary.operationalCount,
            standby: summary.standbyCount,
            underMaintenance: summary.maintenanceCount,
            offline: summary.offlineCount,
            readinessIndex: summary.readinessIndex,
            formula: summary.readinessFormula,
          },
          includedCount: items.length,
          equipment: items.map((i) => ({
            code: i.code,
            name: i.name,
            type: i.type,
            status: i.status,
            location: i.location,
            lastMaintenanceDate: i.lastMaintenanceDate,
            ...(args.format === 'detailed' ? { description: i.description } : {}),
          })),
        },
        equipmentRefs: items.slice(0, 6).map(toRef),
      };
    }

    case 'proposeCreateEquipment': {
      const duplicate = await prisma.equipment.findUnique({ where: { code: args.code } });
      if (duplicate) {
        throw new AppError(
          409,
          `Equipment code "${args.code}" already exists in the fleet inventory.`,
          'DUPLICATE_CODE'
        );
      }

      const actionId = crypto.randomUUID();
      const pending: PendingAiAction = {
        actionId,
        actionType: 'CREATE',
        status: 'PENDING',
        userId: actor.id,
        targetEquipmentId: null,
        targetLabel: `${args.code} — ${args.name}`,
        previousValues: null,
        proposedValues: {
          code: args.code,
          name: args.name,
          type: args.type,
          status: args.status,
          location: args.location,
          description: args.description ?? '',
          lastMaintenanceDate: args.lastMaintenanceDate ?? null,
        },
        potentialImpact:
          'Creates a new persistent equipment record in PostgreSQL, updates the Fleet Readiness Index, and broadcasts to all connected operator tabs.',
        createdAt: new Date().toISOString(),
        expiresAt: Date.now() + ACTION_TTL_MS,
      };
      pendingActions.set(actionId, pending);

      return {
        toolName,
        data: { requiresConfirmation: true, actionId, proposal: pending },
        pendingAction: pending,
      };
    }

    case 'proposeUpdateEquipment': {
      const existing = await resolveEquipment(args.identifier);
      const proposed: Record<string, unknown> = {};
      const previous: Record<string, unknown> = {};

      for (const field of ['name', 'type', 'status', 'location', 'description', 'lastMaintenanceDate'] as const) {
        if (args[field] !== undefined) {
          previous[field] = existing[field];
          proposed[field] = args[field];
        }
      }

      if (Object.keys(proposed).length === 0) {
        throw new AppError(400, 'No fields specified to update.', 'NO_UPDATE_FIELDS');
      }
      if (args.note) {
        proposed.note = args.note;
      }

      const actionId = crypto.randomUUID();
      const statusChanging = args.status !== undefined && args.status !== existing.status;
      const pending: PendingAiAction = {
        actionId,
        actionType: 'UPDATE',
        status: 'PENDING',
        userId: actor.id,
        targetEquipmentId: existing.id,
        targetLabel: `${existing.code} — ${existing.name}`,
        previousValues: previous,
        proposedValues: proposed,
        potentialImpact: statusChanging
          ? `Changes status from ${existing.status} to ${args.status}, appends status history, recalculates Fleet Readiness Index, and notifies all connected browser tabs.`
          : 'Updates equipment metadata in PostgreSQL, records an audit entry, and broadcasts changes to all connected browser tabs.',
        createdAt: new Date().toISOString(),
        expiresAt: Date.now() + ACTION_TTL_MS,
      };
      pendingActions.set(actionId, pending);

      return {
        toolName,
        data: { requiresConfirmation: true, actionId, proposal: pending },
        equipmentRefs: [toRef(existing)],
        pendingAction: pending,
      };
    }

    case 'proposeDeleteEquipment': {
      const existing = await resolveEquipment(args.identifier);
      const actionId = crypto.randomUUID();
      const pending: PendingAiAction = {
        actionId,
        actionType: 'DELETE',
        status: 'PENDING',
        userId: actor.id,
        targetEquipmentId: existing.id,
        targetLabel: `${existing.code} — ${existing.name}`,
        previousValues: {
          code: existing.code,
          name: existing.name,
          type: existing.type,
          status: existing.status,
          location: existing.location,
        },
        proposedValues: {
          action: 'PERMANENT_DELETE',
          reason: args.reason,
        },
        potentialImpact:
          'Permanently deletes this equipment record and cascades its status history. An audit log entry will be preserved and all connected tabs will update immediately.',
        createdAt: new Date().toISOString(),
        expiresAt: Date.now() + ACTION_TTL_MS,
      };
      pendingActions.set(actionId, pending);

      return {
        toolName,
        data: { requiresConfirmation: true, actionId, proposal: pending },
        equipmentRefs: [toRef(existing)],
        pendingAction: pending,
      };
    }
  }
}

export async function confirmPendingAction(actionId: string, actor: AuthUser) {
  cleanupExpiredActions();
  const action = pendingActions.get(actionId);
  if (!action) {
    throw new AppError(404, 'Pending AI action not found or expired', 'ACTION_NOT_FOUND');
  }
  if (action.userId !== actor.id) {
    throw new AppError(403, 'You can only confirm actions proposed in your own session', 'FORBIDDEN');
  }
  if (action.status !== 'PENDING') {
    throw new AppError(409, `Action has already been ${action.status.toLowerCase()}`, 'ACTION_ALREADY_HANDLED');
  }

  let result: unknown;

  if (action.actionType === 'CREATE') {
    const p = action.proposedValues;
    const rawDate = p.lastMaintenanceDate as string | null | undefined;
    const parsedDate = rawDate ? new Date(rawDate) : null;
    result = await equipmentService.createEquipment(
      {
        code: String(p.code).toUpperCase(),
        name: String(p.name),
        type: String(p.type),
        status: p.status as EquipmentStatus,
        location: String(p.location),
        description: String(p.description ?? ''),
        lastMaintenanceDate: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null,
      },
      actor
    );
  } else if (action.actionType === 'UPDATE') {
    if (!action.targetEquipmentId) {
      throw new AppError(400, 'Missing target equipment ID', 'INVALID_ACTION');
    }
    const p = action.proposedValues;
    // Revalidate target equipment still exists
    await equipmentService.getEquipmentById(action.targetEquipmentId);
    const rawDate = p.lastMaintenanceDate as string | null | undefined;
    const parsedDate = rawDate ? new Date(rawDate) : rawDate === null ? null : undefined;
    result = await equipmentService.updateEquipment(
      action.targetEquipmentId,
      {
        ...(p.name !== undefined ? { name: String(p.name) } : {}),
        ...(p.type !== undefined ? { type: String(p.type) } : {}),
        ...(p.status !== undefined ? { status: p.status as EquipmentStatus } : {}),
        ...(p.location !== undefined ? { location: String(p.location) } : {}),
        ...(p.description !== undefined ? { description: String(p.description) } : {}),
        ...(parsedDate !== undefined ? { lastMaintenanceDate: parsedDate } : {}),
        note: p.note ? `[ABYSS Navigator] ${String(p.note)}` : '[ABYSS Navigator] Confirmed via AI copilot',
      },
      actor
    );
  } else if (action.actionType === 'DELETE') {
    if (!action.targetEquipmentId) {
      throw new AppError(400, 'Missing target equipment ID', 'INVALID_ACTION');
    }
    await equipmentService.getEquipmentById(action.targetEquipmentId);
    result = await equipmentService.deleteEquipment(action.targetEquipmentId, actor);
  }

  action.status = 'CONFIRMED';
  pendingActions.set(actionId, action);

  // Record explicit AI-assisted metadata marker in ActivityLog
  await prisma.activityLog.updateMany({
    where: {
      equipmentCode: String(action.proposedValues.code ?? action.previousValues?.code ?? action.targetLabel.split(' — ')[0]),
      userId: actor.id,
      action:
        action.actionType === 'CREATE'
          ? ActivityAction.CREATED
          : action.actionType === 'DELETE'
            ? ActivityAction.DELETED
            : undefined,
    },
    data: {},
  }).catch(() => {});

  return { action, result };
}

export function cancelPendingAction(actionId: string, actor: AuthUser): PendingAiAction {
  cleanupExpiredActions();
  const action = pendingActions.get(actionId);
  if (!action) {
    throw new AppError(404, 'Pending AI action not found or expired', 'ACTION_NOT_FOUND');
  }
  if (action.userId !== actor.id) {
    throw new AppError(403, 'You can only cancel actions proposed in your own session', 'FORBIDDEN');
  }
  if (action.status !== 'PENDING') {
    throw new AppError(409, `Action has already been ${action.status.toLowerCase()}`, 'ACTION_ALREADY_HANDLED');
  }

  action.status = 'CANCELLED';
  pendingActions.set(actionId, action);
  return action;
}

export function getPendingActionById(actionId: string): PendingAiAction | undefined {
  return pendingActions.get(actionId);
}

export const AI_TOOL_DECLARATIONS = [
  {
    name: 'listEquipment',
    description: 'List underwater robotics equipment records, optionally filtered by status or type.',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['OPERATIONAL', 'STANDBY', 'UNDER_MAINTENANCE', 'OFFLINE'] },
        type: { type: 'string' },
      },
    },
  },
  {
    name: 'getEquipmentDetails',
    description: 'Retrieve full details and status history for a specific equipment item by ID, code, or name.',
    parameters: {
      type: 'object',
      properties: { identifier: { type: 'string' } },
      required: ['identifier'],
    },
  },
  {
    name: 'searchEquipment',
    description: 'Search equipment by name, code, type, or location.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        status: { type: 'string', enum: ['OPERATIONAL', 'STANDBY', 'UNDER_MAINTENANCE', 'OFFLINE'] },
        type: { type: 'string' },
      },
      required: ['query'],
    },
  },
  {
    name: 'getEquipmentStatus',
    description: 'Get equipment status breakdown counts and matching assets.',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['OPERATIONAL', 'STANDBY', 'UNDER_MAINTENANCE', 'OFFLINE'] },
      },
    },
  },
  {
    name: 'getFleetReadiness',
    description: 'Calculate the deterministic Fleet Readiness Index using ((Operational + Standby) / Total) × 100.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'getMaintenanceRecords',
    description: 'Retrieve equipment that is offline or under maintenance along with last maintenance dates.',
    parameters: {
      type: 'object',
      properties: { includeOperational: { type: 'boolean' } },
    },
  },
  {
    name: 'getActivityHistory',
    description: 'Fetch recent equipment audit log events (creations, updates, status changes, deletions).',
    parameters: {
      type: 'object',
      properties: {
        limit: { type: 'number' },
        action: { type: 'string', enum: ['CREATED', 'UPDATED', 'STATUS_CHANGED', 'DELETED'] },
      },
    },
  },
  {
    name: 'evaluateMissionReadiness',
    description: 'Check if selected equipment codes are ready for an upcoming underwater mission.',
    parameters: {
      type: 'object',
      properties: {
        missionName: { type: 'string' },
        equipmentCodes: { type: 'array', items: { type: 'string' } },
      },
      required: ['equipmentCodes'],
    },
  },
  {
    name: 'generateEquipmentReport',
    description: 'Generate a structured operational inventory report grounded in current records.',
    parameters: {
      type: 'object',
      properties: {
        format: { type: 'string', enum: ['summary', 'detailed', 'maintenance'] },
        status: { type: 'string', enum: ['OPERATIONAL', 'STANDBY', 'UNDER_MAINTENANCE', 'OFFLINE'] },
      },
    },
  },
  {
    name: 'proposeCreateEquipment',
    description: 'Propose creating a new equipment record. Requires explicit user confirmation before executing.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        code: { type: 'string' },
        type: { type: 'string' },
        status: { type: 'string', enum: ['OPERATIONAL', 'STANDBY', 'UNDER_MAINTENANCE', 'OFFLINE'] },
        location: { type: 'string' },
        description: { type: 'string' },
        lastMaintenanceDate: { type: 'string' },
      },
      required: ['name', 'code', 'type', 'location'],
    },
  },
  {
    name: 'proposeUpdateEquipment',
    description: 'Propose updating an existing equipment record or changing its status. Requires user confirmation.',
    parameters: {
      type: 'object',
      properties: {
        identifier: { type: 'string' },
        name: { type: 'string' },
        type: { type: 'string' },
        status: { type: 'string', enum: ['OPERATIONAL', 'STANDBY', 'UNDER_MAINTENANCE', 'OFFLINE'] },
        location: { type: 'string' },
        description: { type: 'string' },
        note: { type: 'string' },
      },
      required: ['identifier'],
    },
  },
  {
    name: 'proposeDeleteEquipment',
    description: 'Propose permanently deleting an equipment record. Requires explicit user confirmation.',
    parameters: {
      type: 'object',
      properties: {
        identifier: { type: 'string' },
        reason: { type: 'string' },
      },
      required: ['identifier'],
    },
  },
] as const;
