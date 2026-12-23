import { z } from 'zod';
import { ActivityAction, EquipmentStatus } from '@prisma/client';

export const aiChatRequestSchema = z.object({
  body: z.object({
    message: z
      .string()
      .trim()
      .min(1, 'Message cannot be empty')
      .max(2000, 'Message must be 2000 characters or fewer'),
    history: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          content: z.string().max(4000),
        })
      )
      .max(20)
      .optional()
      .default([]),
  }),
});

export const aiActionIdParamSchema = z.object({
  params: z.object({
    actionId: z.string().trim().min(1, 'Action ID is required'),
  }),
});

// Controlled AI tool parameter schemas
export const listEquipmentToolSchema = z.object({
  status: z.nativeEnum(EquipmentStatus).optional(),
  type: z.string().trim().max(80).optional(),
});

export const getEquipmentDetailsToolSchema = z.object({
  identifier: z.string().trim().min(1).max(120),
});

export const searchEquipmentToolSchema = z.object({
  query: z.string().trim().min(1).max(120),
  status: z.nativeEnum(EquipmentStatus).optional(),
  type: z.string().trim().max(80).optional(),
});

export const getEquipmentStatusToolSchema = z.object({
  status: z.nativeEnum(EquipmentStatus).optional(),
});

export const getFleetReadinessToolSchema = z.object({});

export const getMaintenanceRecordsToolSchema = z.object({
  includeOperational: z.boolean().optional().default(false),
});

export const getActivityHistoryToolSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional().default(15),
  action: z.nativeEnum(ActivityAction).optional(),
});

export const evaluateMissionReadinessToolSchema = z.object({
  missionName: z.string().trim().min(1).max(160).optional().default('Upcoming Operation'),
  equipmentCodes: z.array(z.string().trim().min(1).max(40)).min(1).max(40),
});

export const generateEquipmentReportToolSchema = z.object({
  format: z.enum(['summary', 'detailed', 'maintenance']).optional().default('summary'),
  status: z.nativeEnum(EquipmentStatus).optional(),
});

export const proposeCreateEquipmentToolSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .regex(/^[A-Za-z0-9\-_]+$/, 'Code may only contain letters, numbers, hyphens, and underscores')
    .transform((v) => v.toUpperCase()),
  type: z.string().trim().min(2).max(80),
  status: z.nativeEnum(EquipmentStatus).default(EquipmentStatus.STANDBY),
  location: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional().default(''),
  lastMaintenanceDate: z.string().trim().optional().nullable(),
});

export const proposeUpdateEquipmentToolSchema = z.object({
  identifier: z.string().trim().min(1).max(120),
  name: z.string().trim().min(2).max(120).optional(),
  type: z.string().trim().min(2).max(80).optional(),
  status: z.nativeEnum(EquipmentStatus).optional(),
  location: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  lastMaintenanceDate: z.string().trim().optional().nullable(),
  note: z.string().trim().max(300).optional(),
});

export const proposeDeleteEquipmentToolSchema = z.object({
  identifier: z.string().trim().min(1).max(120),
  reason: z.string().trim().max(300).optional().default('Requested via ABYSS Navigator'),
});

export const AI_TOOL_SCHEMAS = {
  listEquipment: listEquipmentToolSchema,
  getEquipmentDetails: getEquipmentDetailsToolSchema,
  searchEquipment: searchEquipmentToolSchema,
  getEquipmentStatus: getEquipmentStatusToolSchema,
  getFleetReadiness: getFleetReadinessToolSchema,
  getMaintenanceRecords: getMaintenanceRecordsToolSchema,
  getActivityHistory: getActivityHistoryToolSchema,
  evaluateMissionReadiness: evaluateMissionReadinessToolSchema,
  generateEquipmentReport: generateEquipmentReportToolSchema,
  proposeCreateEquipment: proposeCreateEquipmentToolSchema,
  proposeUpdateEquipment: proposeUpdateEquipmentToolSchema,
  proposeDeleteEquipment: proposeDeleteEquipmentToolSchema,
} as const;

export type AiToolName = keyof typeof AI_TOOL_SCHEMAS;
