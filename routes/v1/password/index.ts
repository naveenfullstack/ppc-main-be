import { Router } from 'express';
import { createPassword } from './createPasswords';
import { getAllPasswords, getPasswordsByWorkspace, getPasswordById } from './getPasswords';
import { updatePassword } from './updatePasswords';
import { removePassword } from './removePasswords';
import { jwtMiddleware } from '../../../shared/middleware/jwtMiddleware';

const router = Router();

// All routes require authentication
router.use(jwtMiddleware);

// POST /passwords - Create a new password
router.post('/', createPassword);

// GET /passwords/all - Get all passwords
router.get('/all', getAllPasswords);

// GET /passwords/id/:passwordId - Get password by ID (must be before :workspaceId)
router.get('/id/:passwordId', getPasswordById);

// DELETE /passwords/:passwordId - Delete a password (must be before GET :workspaceId)
router.delete('/id/:passwordId', removePassword);

// PUT /passwords/id/:passwordId - Update a password
router.put('/id/:passwordId', updatePassword);

// GET /passwords/:workspaceId - Get passwords by workspace
router.get('/:workspaceId', getPasswordsByWorkspace);

export default router;
