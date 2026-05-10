import { Router } from 'express';
import authV1Routes from './routes/v1';

const router = Router();

// Mount v1 auth routes
router.use('/v1', authV1Routes);

export default router;
