import { Router } from 'express';
import workspaceV1Routes from './v1';

const router = Router();

router.use('/', workspaceV1Routes);

export { router as Workspace };