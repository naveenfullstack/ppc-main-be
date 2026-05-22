import { Router } from 'express';
import v1Routes from './v1/index';
import appRoutes from './apps/index';

const router = Router();

// Mount service routes
router.use('/v1', v1Routes);
router.use('/apps', appRoutes);

export default router;
