import { ActivityAction } from '@prisma/client';
import { prisma } from '../config/prisma';

export async function listActivity(options: {
  limit?: number;
  offset?: number;
  action?: ActivityAction;
}) {
  const limit = options.limit ?? 50;
  const offset = options.offset ?? 0;
  const where = options.action ? { action: options.action } : {};

  const [items, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.activityLog.count({ where }),
  ]);

  return { items, total, limit, offset };
}
