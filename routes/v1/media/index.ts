import { Router } from 'express';
import folderRoutes from './folders/index';
import { getWorkspaceAssets } from './getWorkspaceAssets';
import { uploadAsset } from './upload';
import upload from '../../../shared/middleware/uploadMiddleware';
import { jwtMiddleware } from '../../../shared/middleware/jwtMiddleware';

const router = Router();

// Upload asset
router.post('/upload', jwtMiddleware, upload.single('file'), uploadAsset);

// Get assets without folder (root level assets)
router.get('/assets', jwtMiddleware, getWorkspaceAssets);

// Mount folder routes
router.use('/folders', jwtMiddleware, folderRoutes);

export default router;
