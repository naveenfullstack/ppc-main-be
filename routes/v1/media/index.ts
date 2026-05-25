import { Router } from 'express';
import folderRoutes from './folders/index';
import { getWorkspaceAssets } from './getWorkspaceAssets';
import { uploadAsset } from './upload';
import { addAssets } from './addAssets';
import { deleteAssets } from './deleteAssets';
import { getAssetsByFolder } from './getAssetsByFolder';
import { getSignedUrl } from './getSignedUrl';
import upload from '../../../shared/middleware/uploadMiddleware';
import { jwtMiddleware } from '../../../shared/middleware/jwtMiddleware';
import uploadInternalAsset from './uploadInternal';
import deleteInternalAsset from './deleteInternal';

const router = Router();

// Upload asset
router.post('/assets/upload', jwtMiddleware, upload.single('file'), uploadAsset);

// Add asset directly to database
router.post('/assets/add', jwtMiddleware, addAssets);

// Delete assets
router.post('/assets/delete', jwtMiddleware, deleteAssets);

// Get assets without folder (root level assets)
router.get('/assets', jwtMiddleware, getWorkspaceAssets);

// Get assets in a specific folder (non-recursive)
router.get('/assets/folder', jwtMiddleware, getAssetsByFolder);

// Generate signed S3 URL for any bucket/key
router.post('/assets/signed-url', jwtMiddleware, getSignedUrl);

// Upload asset to internal bucket
router.post('/assets/upload/internal', jwtMiddleware, upload.single('file'), uploadInternalAsset);

// Delete asset from internal bucket
router.post('/assets/delete/internal', jwtMiddleware, deleteInternalAsset);

// Mount folder routes
router.use('/folders', jwtMiddleware, folderRoutes);

export default router;
