import { Router } from 'express';
import { createFolder } from './createFolder';
import { getFolders } from './getFolders';
import { getFolderTree } from './getFolderTree';
import { getFolderPath } from './getFolderPath';
import { getFolderAssets } from './getFolderAssets';
import { updateFolder } from './UpdateFolder';
import { deleteFolder } from './DeleteFolder';

const router = Router();

// Create a new folder
router.post('/', createFolder);

// Get folder tree (hierarchical structure)
router.get('/tree', getFolderTree);

// Get folder path (full hierarchy from root to folder)
router.get('/path/:folderId', getFolderPath);

// Get assets in a folder
router.get('/assets', getFolderAssets);

// Get all folders for a workspace
router.get('/:workspaceId', getFolders);

// Update a folder
router.put('/:folderId', updateFolder);

// Delete a folder
router.delete('/:folderId', deleteFolder);

export default router;
