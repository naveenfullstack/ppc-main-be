import { Router } from 'express';
import { addTimezone } from './addTimezone';
import { getTimezones } from './getTimezones';
import { deleteTimezone } from './deleteTimezone';
import { jwtMiddleware } from '../../../shared/middleware';

const router = Router();

// All routes require authentication
router.use(jwtMiddleware);

router.post('/', addTimezone);
router.get('/:workspaceId', getTimezones);
router.delete('/:widgetId', deleteTimezone);

export default router;
