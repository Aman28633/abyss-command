import { ActivityAction, EquipmentStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { AuthUser } from '../types';
import { emitFleetEvent, SOCKET_EVENTS } from '../sockets/socketServer';

export interface EquipmentFilters {
  search?: string;
  status?: EquipmentStatus;
  type?: string;
  sortBy?: 'name' | 'code' | 'type' | 'status' | 'location' | 'lastMaintenanceDate' | 'updatedAt' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

function formatStatusLabel(status: EquipmentStatus): string {
  return status.replace(/_/g, ' ');
}

export async function listEquipment(filters: EquipmentFilters = {}) {
  const where: Prisma.EquipmentWhereInput = {};

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.type) {
    where.type = { equals: filters.type, mode: 'insensitive' };
  }

  if (filters.search) {
    const q = filters.search.trim();
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { code: { contains: q, mode: 'insensitive' } },
      { type: { contains: q, mode: 'insensitive' } },
      { location: { contains: q, mode: 'insensitive' } },
    ];
  }

  const orderByField = filters.sortBy ?? 'updatedAt';
  const orderByDir = filters.sortOrder ?? 'desc';

  return prisma.equipment.findMany({
    where,
    orderBy: { [orderByField]: orderByDir },
  });
}

export async function getEquipmentById(id: string) {
  const equipment = await prisma.equipment.findUnique({ where: { id } });
  if (!equipment) {
    throw new AppError(404, 'Equipment not found', 'EQUIPMENT_NOT_FOUND');
  }
  return equipment;
}

export async function getEquipmentHistory(id: string) {
  const exists = await prisma.equipment.findUnique({ where: { id }, select: { id: true } });
  if (!exists) {
    throw new AppError(404, 'Equipment not found', 'EQUIPMENT_NOT_FOUND');
  }

  return prisma.equipmentStatusHistory.findMany({
    where: { equipmentId: id },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createEquipment(
  input: {
    name: string;
    code: string;
    type: string;
    status: EquipmentStatus;
    location: string;
    description?: string;
    lastMaintenanceDate?: Date | null;
  },
  actor: AuthUser
) {
  const existingCode = await prisma.equipment.findUnique({ where: { code: input.code } });
  if (existingCode) {
    throw new AppError(409, `Equipment code "${input.code}" is already in use`, 'DUPLICATE_CODE');
  }

  const result = await prisma.$transaction(async (tx) => {
    const equipment = await tx.equipment.create({
      data: {
        name: input.name,
        code: input.code,
        type: input.type,
        status: input.status,
        location: input.location,
        description: input.description ?? '',
        lastMaintenanceDate: input.lastMaintenanceDate ?? null,
        createdById: actor.id,
        updatedById: actor.id,
      },
    });

    await tx.equipmentStatusHistory.create({
      data: {
        equipmentId: equipment.id,
        previousStatus: null,
        newStatus: equipment.status,
        note: 'Equipment registered in fleet inventory',
        changedByName: actor.name,
        changedById: actor.id,
      },
    });

    const activity = await tx.activityLog.create({
      data: {
        action: ActivityAction.CREATED,
        equipmentId: equipment.id,
        equipmentCode: equipment.code,
        equipmentName: equipment.name,
        summary: `Added ${equipment.code} (${equipment.name}) with status ${formatStatusLabel(equipment.status)}`,
        details: {
          type: equipment.type,
          location: equipment.location,
          status: equipment.status,
        },
        userId: actor.id,
        userName: actor.name,
      },
    });

    return { equipment, activity };
  });

  // Broadcast strictly AFTER successful DB transaction
  emitFleetEvent(SOCKET_EVENTS.EQUIPMENT_CREATED, result.equipment);
  emitFleetEvent(SOCKET_EVENTS.ACTIVITY_CREATED, result.activity);

  return result.equipment;
}

export async function updateEquipment(
  id: string,
  input: {
    name?: string;
    code?: string;
    type?: string;
    status?: EquipmentStatus;
    location?: string;
    description?: string;
    lastMaintenanceDate?: Date | null;
    note?: string;
  },
  actor: AuthUser
) {
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.equipment.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Equipment not found', 'EQUIPMENT_NOT_FOUND');
    }

    if (input.code && input.code !== existing.code) {
      const conflict = await tx.equipment.findUnique({ where: { code: input.code } });
      if (conflict) {
        throw new AppError(409, `Equipment code "${input.code}" is already in use`, 'DUPLICATE_CODE');
      }
    }

    const statusChanged = input.status !== undefined && input.status !== existing.status;

    const updated = await tx.equipment.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.code !== undefined ? { code: input.code } : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.lastMaintenanceDate !== undefined
          ? { lastMaintenanceDate: input.lastMaintenanceDate }
          : {}),
        updatedById: actor.id,
      },
    });

    const changedFields: string[] = [];
    if (input.name !== undefined && input.name !== existing.name) changedFields.push('name');
    if (input.code !== undefined && input.code !== existing.code) changedFields.push('code');
    if (input.type !== undefined && input.type !== existing.type) changedFields.push('type');
    if (input.location !== undefined && input.location !== existing.location) changedFields.push('location');
    if (input.description !== undefined && input.description !== existing.description) changedFields.push('description');
    if (input.lastMaintenanceDate !== undefined) changedFields.push('last maintenance date');

    if (statusChanged && input.status) {
      await tx.equipmentStatusHistory.create({
        data: {
          equipmentId: updated.id,
          previousStatus: existing.status,
          newStatus: input.status,
          note: input.note ?? 'Status updated during record edit',
          changedByName: actor.name,
          changedById: actor.id,
        },
      });
    }

    const activity = await tx.activityLog.create({
      data: {
        action: statusChanged ? ActivityAction.STATUS_CHANGED : ActivityAction.UPDATED,
        equipmentId: updated.id,
        equipmentCode: updated.code,
        equipmentName: updated.name,
        summary: statusChanged
          ? `${updated.code} status changed from ${formatStatusLabel(existing.status)} to ${formatStatusLabel(updated.status)}`
          : `Updated ${updated.code} (${changedFields.join(', ') || 'details'})`,
        details: {
          previousStatus: existing.status,
          newStatus: updated.status,
          changedFields,
          note: input.note ?? undefined,
        },
        userId: actor.id,
        userName: actor.name,
      },
    });

    return {
      equipment: updated,
      activity,
      previousStatus: existing.status,
      statusChanged,
    };
  });

  emitFleetEvent(SOCKET_EVENTS.EQUIPMENT_UPDATED, result.equipment);
  if (result.statusChanged) {
    emitFleetEvent(SOCKET_EVENTS.EQUIPMENT_STATUS_CHANGED, {
      equipment: result.equipment,
      previousStatus: result.previousStatus,
      newStatus: result.equipment.status,
    });
  }
  emitFleetEvent(SOCKET_EVENTS.ACTIVITY_CREATED, result.activity);

  return result.equipment;
}

export async function updateEquipmentStatus(
  id: string,
  status: EquipmentStatus,
  note: string,
  actor: AuthUser
) {
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.equipment.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Equipment not found', 'EQUIPMENT_NOT_FOUND');
    }

    const updated = await tx.equipment.update({
      where: { id },
      data: {
        status,
        updatedById: actor.id,
      },
    });

    await tx.equipmentStatusHistory.create({
      data: {
        equipmentId: updated.id,
        previousStatus: existing.status,
        newStatus: status,
        note,
        changedByName: actor.name,
        changedById: actor.id,
      },
    });

    const activity = await tx.activityLog.create({
      data: {
        action: ActivityAction.STATUS_CHANGED,
        equipmentId: updated.id,
        equipmentCode: updated.code,
        equipmentName: updated.name,
        summary: `${updated.code} status changed from ${formatStatusLabel(existing.status)} to ${formatStatusLabel(status)}`,
        details: {
          previousStatus: existing.status,
          newStatus: status,
          note: note || undefined,
        },
        userId: actor.id,
        userName: actor.name,
      },
    });

    return { equipment: updated, activity, previousStatus: existing.status };
  });

  emitFleetEvent(SOCKET_EVENTS.EQUIPMENT_STATUS_CHANGED, {
    equipment: result.equipment,
    previousStatus: result.previousStatus,
    newStatus: result.equipment.status,
  });
  emitFleetEvent(SOCKET_EVENTS.ACTIVITY_CREATED, result.activity);

  return result.equipment;
}

export async function deleteEquipment(id: string, actor: AuthUser) {
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.equipment.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Equipment not found', 'EQUIPMENT_NOT_FOUND');
    }

    await tx.equipment.delete({ where: { id } });

    const activity = await tx.activityLog.create({
      data: {
        action: ActivityAction.DELETED,
        equipmentId: null,
        equipmentCode: existing.code,
        equipmentName: existing.name,
        summary: `Removed ${existing.code} (${existing.name}) from fleet inventory`,
        details: {
          lastKnownStatus: existing.status,
          type: existing.type,
          location: existing.location,
        },
        userId: actor.id,
        userName: actor.name,
      },
    });

    return { deleted: existing, activity };
  });

  emitFleetEvent(SOCKET_EVENTS.EQUIPMENT_DELETED, {
    id: result.deleted.id,
    code: result.deleted.code,
    name: result.deleted.name,
  });
  emitFleetEvent(SOCKET_EVENTS.ACTIVITY_CREATED, result.activity);

  return { id: result.deleted.id, code: result.deleted.code };
}
