import { Router } from 'express';
import workspaceV1Routes from './routes/v1';

const router = Router();

// Mount v1 workspace routes
router.use('/v1', workspaceV1Routes);

export default router;
