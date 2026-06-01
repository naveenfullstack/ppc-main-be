import { Router } from 'express';
import v1Routes from './v1/index';
import appRoutes from './apps/index';
import { validateHeaders } from '../shared/middleware/validateHeaders';

const router = Router();

// Mount service routes
router.use('/v1', validateHeaders, v1Routes);
router.use('/apps', validateHeaders, appRoutes);
export default router;
