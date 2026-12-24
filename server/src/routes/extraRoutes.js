import { Router } from 'express';
import * as c from '../controllers/extraController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect);
router.get('/verify', authorize('citizen'), c.toVerify);
router.post('/verify/:id', authorize('citizen'), c.verify);
router.patch('/visit/:id', authorize('officer'), c.visit);
export default router;