import { Router } from 'express';
import notificationRoutes from './notification/index';
import authRoutes from './auth/index';
import workspaceRoutes from './workspace/index';
import passwordRoutes from './password/index';
import worldClockRoutes from './worldClock/index';
import domainRoutes from './domain/index';
import mediaRoutes from './media/index';

const router = Router();

// Mount service routes
router.use('/notification', notificationRoutes);
router.use('/worldclock', worldClockRoutes);
router.use('/auth', authRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/passwords', passwordRoutes);
router.use('/domains', domainRoutes);
router.use('/media', mediaRoutes);

export default router;
