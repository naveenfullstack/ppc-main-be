import { Router } from 'express';
import notificationRoutes from './notification';
import authRoutes from './auth';
import workspaceRoutes from './workspace';

const router = Router();

// Mount service routes
router.use('/notification', notificationRoutes);
router.use('/auth', authRoutes);
router.use('/workspaces', workspaceRoutes);

export default router;
