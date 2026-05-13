import { Router } from 'express';
import { jwtMiddleware } from '../../../../shared/middleware/jwtMiddleware';
import { createWorkspace } from './createWorkspace';
import { getAllWorkspaces, getWorkspaceById } from './getWorkspaces';
import { updateWorkspace } from './updateWorkspace';
import { deleteWorkspace } from './deleteWorkspace';

const router = Router();

// Create workspace
router.post('/', jwtMiddleware, createWorkspace);

// Get all workspaces
router.get('/', jwtMiddleware, getAllWorkspaces);

// Get workspace by ID
router.get('/:workspaceId', jwtMiddleware, getWorkspaceById);

// Update workspace
router.put('/:workspaceId', jwtMiddleware, updateWorkspace);

// Delete workspace
router.delete('/:workspaceId', jwtMiddleware, deleteWorkspace);

export default router;
