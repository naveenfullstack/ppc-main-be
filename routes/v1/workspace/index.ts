import { Router } from 'express';
import { jwtMiddleware } from '../../../shared/middleware/jwtMiddleware';
import { createWorkspace } from './createWorkspace';
import { getAllWorkspaces, getWorkspaceById } from './getWorkspaces';
import { updateWorkspace } from './updateWorkspace';
import { getBillingByWorkspaceId } from './getBilling';

const router = Router();

// Create workspace
router.post('/', jwtMiddleware, createWorkspace);

// Get all workspaces
router.get('/', jwtMiddleware, getAllWorkspaces);

// Get billing by billing ID
router.get('/billing/:billingId', jwtMiddleware, getBillingByWorkspaceId);

// Get workspace by ID
router.get('/:workspaceId', jwtMiddleware, getWorkspaceById);

// Update workspace
router.put('/:workspaceId', jwtMiddleware, updateWorkspace);

export default router;
