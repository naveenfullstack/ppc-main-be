import { Router } from 'express';
import notificationRoutes from './notification';
import authRoutes from './auth';

const router = Router();

// Mount service routes
router.use('/notification', notificationRoutes);
router.use('/auth', authRoutes);

export default router;
