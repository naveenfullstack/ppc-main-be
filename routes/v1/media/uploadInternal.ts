import { Request, Response } from 'express';
import {
    uploadFileToInternalS3,
    getExtensionFromMimeTypeInternal,
    generateAssetIdInternal,
    generateS3KeyInternal,
} from '../../../shared/utils/s3InternalUtils';
import path from 'path';

export async function uploadInternalAsset(req: Request, res: Response) {
    const file = (req as any).file;
    if (!file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const workspaceId = req.body.workspaceId || 'global';
    const assetId = generateAssetIdInternal();

    // Allow any file type: prefer original filename extension, fallback to mime-based mapping, then 'bin'
    let ext = 'bin';
    try {
        const origExt = path.extname(file.originalname || '').replace('.', '');
        if (origExt) ext = origExt;
        else ext = getExtensionFromMimeTypeInternal(file.mimetype || '') || 'bin';
    } catch (e) {
        ext = getExtensionFromMimeTypeInternal(file.mimetype || '') || 'bin';
    }

    const s3Key = generateS3KeyInternal(workspaceId, assetId, ext, false);

    const result = await uploadFileToInternalS3(file.buffer, s3Key, file.mimetype || 'application/octet-stream');

    if (!result.success) return res.status(500).json({ success: false, error: result.error });

    return res.json({ success: true, s3Url: result.s3Url, s3Key: result.s3Key });
}

export default uploadInternalAsset;
