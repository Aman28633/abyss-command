import { z } from 'zod';
import { EquipmentStatus } from '@prisma/client';

const optionalDateString = z
  .union([z.string().trim(), z.null()])
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return 'INVALID_DATE';
    }
    return parsed;
  })
  .refine((value) => value !== 'INVALID_DATE', {
    message: 'Last maintenance date must be a valid ISO or YYYY-MM-DD date',
  });

export const createEquipmentSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Equipment name must be at least 2 characters').max(120),
    code: z
      .string()
      .trim()
      .min(2, 'Equipment code must be at least 2 characters')
      .max(32)
      .regex(/^[A-Za-z0-9\-_]+$/, 'Code may only contain letters, numbers, hyphens, and underscores')
      .transform((v) => v.toUpperCase()),
    type: z.string().trim().min(2, 'Equipment type is required').max(80),
    status: z.nativeEnum(EquipmentStatus).default(EquipmentStatus.STANDBY),
    location: z.string().trim().min(2, 'Location is required').max(120),
    description: z.string().trim().max(1000).optional().default(''),
    lastMaintenanceDate: optionalDateString,
  }),
});

export const updateEquipmentSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1, 'Equipment ID is required'),
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      code: z
        .string()
        .trim()
        .min(2)
        .max(32)
        .regex(/^[A-Za-z0-9\-_]+$/, 'Code may only contain letters, numbers, hyphens, and underscores')
        .transform((v) => v.toUpperCase())
        .optional(),
      type: z.string().trim().min(2).max(80).optional(),
      status: z.nativeEnum(EquipmentStatus).optional(),
      location: z.string().trim().min(2).max(120).optional(),
      description: z.string().trim().max(1000).optional(),
      lastMaintenanceDate: optionalDateString,
      note: z.string().trim().max(300).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const updateEquipmentStatusSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1, 'Equipment ID is required'),
  }),
  body: z.object({
    status: z.nativeEnum(EquipmentStatus),
    note: z.string().trim().max(300).optional().default(''),
  }),
});

export const equipmentIdParamSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1, 'Equipment ID is required'),
  }),
});

export const listEquipmentQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.nativeEnum(EquipmentStatus).optional(),
    type: z.string().trim().optional(),
    sortBy: z
      .enum(['name', 'code', 'type', 'status', 'location', 'lastMaintenanceDate', 'updatedAt', 'createdAt'])
      .optional()
      .default('updatedAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  }),
});

export const listActivityQuerySchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().min(1).max(200).optional().default(50),
    offset: z.coerce.number().int().min(0).optional().default(0),
    action: z.enum(['CREATED', 'UPDATED', 'STATUS_CHANGED', 'DELETED']).optional(),
  }),
});
