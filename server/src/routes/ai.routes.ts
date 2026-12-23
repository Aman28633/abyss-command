import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as aiController from '../controllers/ai.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { env } from '../config/env';
import { aiActionIdParamSchema, aiChatRequestSchema } from '../validators/ai.validator';

const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.AI_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: {
    success: false,
    error: {
      code: 'AI_RATE_LIMIT_EXCEEDED',
      message: 'Too many AI Navigator requests. Please wait a moment and try again.',
    },
  },
});

const router = Router();

router.use(authenticate);
router.use(aiRateLimiter);

router.get('/status', aiController.getStatus);
router.post('/chat', validate(aiChatRequestSchema), aiController.chat);
router.post('/tools/:toolName', aiController.runTool);
router.post('/actions/:actionId/confirm', validate(aiActionIdParamSchema), aiController.confirmAction);
router.post('/actions/:actionId/cancel', validate(aiActionIdParamSchema), aiController.cancelAction);

export default router;
