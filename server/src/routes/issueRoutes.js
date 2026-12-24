import { Router } from 'express';
import * as c from '../controllers/issueController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadSingle, uploadMultiple } from '../middleware/upload.js';

const router = Router();
router.use(protect);

// IMPORTANT: fixed paths (/stats, /map, /my-issues...) must be declared BEFORE '/:id',
// otherwise Express would treat "stats" as an issue id.
router.get('/stats', c.getStats);
router.get('/map', c.getMapIssues);
router.get('/my-issues', authorize('citizen'), c.getMyIssues);
router.get('/updates/recent', authorize('citizen'), c.getRecentUpdates);

router.get('/nearby', authorize('citizen'), c.getNearby);
router.get('/queue', authorize('officer', 'admin'), c.getQueue);
router.post('/:id/support', authorize('citizen'), c.supportIssue);
router.patch('/:id/confirm', authorize('citizen'), c.confirmFix);

router.route('/').get(c.getIssues).post(authorize('citizen'), uploadSingle, c.createIssue);

router.get('/:id/timeline', c.getTimeline);
router.patch('/:id/status', uploadMultiple, c.updateStatus);
router.patch('/:id/assign', authorize('admin'), c.assignIssue);

router.route('/:id').get(c.getIssue).put(authorize('citizen'), uploadSingle, c.updateIssue).delete(c.deleteIssue);

export default router;