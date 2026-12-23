import { Router } from 'express';
import { prisma } from '../config/prisma';
import authRoutes from './auth.routes';
import equipmentRoutes from './equipment.routes';
import activityRoutes from './activity.routes';
import dashboardRoutes from './dashboard.routes';
import aiRoutes from './ai.routes';

const router = Router();

router.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        service: 'abyss-command-api',
        database: 'connected',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.round(process.uptime()),
      },
    });
  } catch {
    res.status(503).json({
      success: false,
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database connectivity check failed',
      },
    });
  }
});

router.use('/auth', authRoutes);
router.use('/equipment', equipmentRoutes);
router.use('/activity', activityRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/ai', aiRoutes);

export default router;
