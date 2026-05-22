import { Router } from 'express';
import { jwtMiddleware } from '../../../shared/middleware';
import { createApiKey } from './createApiKey';
import { getApiKeysByWorkspace } from './getApiKeysByWorkspace';
import { deleteApiKey } from './deleteApiKey';
import { updateApiKey } from './updateApiKey';

const router = Router();

router.post('/keys', jwtMiddleware, createApiKey);
router.get('/keys/workspace/:workspaceId', jwtMiddleware, getApiKeysByWorkspace);
router.put('/keys/:keyId', jwtMiddleware, updateApiKey);
router.delete('/keys/:keyId', jwtMiddleware, deleteApiKey);

export default router;
