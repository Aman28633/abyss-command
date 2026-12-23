import { Router } from 'express';
import * as equipmentController from '../controllers/equipment.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createEquipmentSchema,
  equipmentIdParamSchema,
  listEquipmentQuerySchema,
  updateEquipmentSchema,
  updateEquipmentStatusSchema,
} from '../validators/equipment.validator';

const router = Router();

router.use(authenticate);

router.get('/', validate(listEquipmentQuerySchema), equipmentController.list);
router.post('/', validate(createEquipmentSchema), equipmentController.create);
router.get('/:id', validate(equipmentIdParamSchema), equipmentController.getById);
router.patch('/:id', validate(updateEquipmentSchema), equipmentController.update);
router.patch('/:id/status', validate(updateEquipmentStatusSchema), equipmentController.updateStatus);
router.delete('/:id', validate(equipmentIdParamSchema), equipmentController.remove);
router.get('/:id/history', validate(equipmentIdParamSchema), equipmentController.getHistory);

export default router;
