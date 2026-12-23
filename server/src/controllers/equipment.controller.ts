import { Request, Response, NextFunction } from 'express';
import { EquipmentStatus } from '@prisma/client';
import * as equipmentService from '../services/equipment.service';
import { AppError } from '../middleware/errorHandler';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { search, status, type, sortBy, sortOrder } = req.query as {
      search?: string;
      status?: EquipmentStatus;
      type?: string;
      sortBy?: 'name' | 'code' | 'type' | 'status' | 'location' | 'lastMaintenanceDate' | 'updatedAt' | 'createdAt';
      sortOrder?: 'asc' | 'desc';
    };

    const items = await equipmentService.listEquipment({
      search,
      status,
      type,
      sortBy,
      sortOrder,
    });
    res.status(200).json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const item = await equipmentService.getEquipmentById(req.params.id);
    res.status(200).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
}

export async function getHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const history = await equipmentService.getEquipmentHistory(req.params.id);
    res.status(200).json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Unauthorized', 'UNAUTHORIZED');
    }
    const created = await equipmentService.createEquipment(req.body, req.user);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Unauthorized', 'UNAUTHORIZED');
    }
    const updated = await equipmentService.updateEquipment(req.params.id, req.body, req.user);
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Unauthorized', 'UNAUTHORIZED');
    }
    const { status, note } = req.body;
    const updated = await equipmentService.updateEquipmentStatus(
      req.params.id,
      status,
      note ?? '',
      req.user
    );
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Unauthorized', 'UNAUTHORIZED');
    }
    const result = await equipmentService.deleteEquipment(req.params.id, req.user);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
