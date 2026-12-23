import { Router } from 'express';
import * as activityController from '../controllers/activity.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { listActivityQuerySchema } from '../validators/equipment.validator';

const router = Router();

router.use(authenticate);
router.get('/', validate(listActivityQuerySchema), activityController.list);

export default router;
