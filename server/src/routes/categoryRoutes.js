import { Router } from 'express';
import * as c from '../controllers/categoryController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect);

// Read access for any authenticated user
router.get('/', c.getCategories);
// Write access only for admins
router.post('/', authorize('admin'), c.createCategory);
router.put('/:id', authorize('admin'), c.updateCategory);
router.delete('/:id', authorize('admin'), c.deleteCategory);

export default router;