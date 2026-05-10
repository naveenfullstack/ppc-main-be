import { Router } from 'express';
import notificationV1Routes from './routes/v1';

const router = Router();

// Mount v1 notification routes
router.use('/v1', notificationV1Routes);

export default router;
