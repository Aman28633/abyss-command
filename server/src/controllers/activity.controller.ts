import { Request, Response, NextFunction } from 'express';
import { ActivityAction } from '@prisma/client';
import * as activityService from '../services/activity.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { limit, offset, action } = req.query as {
      limit?: number;
      offset?: number;
      action?: ActivityAction;
    };
    const data = await activityService.listActivity({
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
      action,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
