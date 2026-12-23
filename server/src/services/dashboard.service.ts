import { EquipmentStatus } from '@prisma/client';
import { prisma } from '../config/prisma';

export async function getDashboardSummary() {
  const [equipment, recentActivity] = await Promise.all([
    prisma.equipment.findMany({
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 12,
    }),
  ]);

  const total = equipment.length;
  const counts = {
    OPERATIONAL: 0,
    STANDBY: 0,
    UNDER_MAINTENANCE: 0,
    OFFLINE: 0,
  };

  for (const item of equipment) {
    counts[item.status] += 1;
  }

  const readyCount = counts.OPERATIONAL + counts.STANDBY;
  const readinessIndex = total > 0 ? Math.round((readyCount / total) * 100) : 0;

  const attentionItems = equipment.filter(
    (item) =>
      item.status === EquipmentStatus.OFFLINE ||
      item.status === EquipmentStatus.UNDER_MAINTENANCE
  );

  return {
    totalEquipment: total,
    operationalCount: counts.OPERATIONAL,
    standbyCount: counts.STANDBY,
    maintenanceCount: counts.UNDER_MAINTENANCE,
    offlineCount: counts.OFFLINE,
    readinessIndex,
    readinessFormula: '((Operational + Standby) / Total Equipment) × 100',
    statusDistribution: [
      { status: EquipmentStatus.OPERATIONAL, count: counts.OPERATIONAL },
      { status: EquipmentStatus.STANDBY, count: counts.STANDBY },
      { status: EquipmentStatus.UNDER_MAINTENANCE, count: counts.UNDER_MAINTENANCE },
      { status: EquipmentStatus.OFFLINE, count: counts.OFFLINE },
    ],
    attentionItems,
    recentActivity,
  };
}
