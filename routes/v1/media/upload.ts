import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';
import { assetColumnMap, dbRowToCamelCase } from '../../../shared/utils/dbColumnMapper';
import { uploadFileToS3, generateS3Key, sanitizeFileName, generateAssetId, getExtensionFromMimeType } from '../../../shared/utils/s3Utils';

export const uploadAsset = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized - userId not found',
      });
      return;
    }

    const { workspaceId, folderId, fileName } = req.body;
    const file = (req as any).file;

    // Validate required fields
    if (!workspaceId) {
      res.status(400).json({
        success: false,
        error: 'workspaceId is required',
      });
      return;
    }

    if (!file) {
      res.status(400).json({
        success: false,
        error: 'File is required',
      });
      return;
    }

    if (!fileName) {
      res.status(400).json({
        success: false,
        error: 'fileName is required',
      });
      return;
    }

    // Generate asset ID and prepare file info
    const assetId = generateAssetId();
    let fileExtension = fileName.split('.').pop() || '';
    
    // If no valid extension found, use MIME type to determine extension
    if (!fileExtension || fileExtension === fileName) {
      fileExtension = getExtensionFromMimeType(file.mimetype);
    }
    
    const sanitized = sanitizeFileName(fileName);

    // Generate S3 key
    const s3Key = generateS3Key(workspaceId, assetId, fileExtension);

    // Upload to S3
    const s3Result = await uploadFileToS3(file.buffer, s3Key, file.mimetype, {
      bucketName: `${process.env.S3_BUCKET_NAME_CLIENT}-qa-${process.env.AWS_ID}`,
      metadata: {
        assetid: assetId,
        filename: sanitized,
        filesize: file.size.toString(),
        filetype: file.mimetype,
        workspaceid: workspaceId,
        folderid: folderId || '',
        uploadedby: userId,
        uploadedat: new Date().toISOString(),
      },
    });

    console.log('S3 Result:', s3Result);

    // Only proceed to DB save if S3 upload was successful
    if (!s3Result.success) {
      console.error('S3 upload failed:', s3Result.error);
      res.status(500).json({
        success: false,
        error: 'Failed to upload file to S3',
        message: s3Result.error,
      });
      return;
    }

    // Save to PostgreSQL (only if S3 upload succeeded)
    const insertResult = await pool.query(
      `INSERT INTO ${tables.ASSETS} 
       (asset_id, file_id, file_name, file_type, size, folder_id, workspace_id, s3_url, s3_key, preview, created_at, updated_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
       RETURNING asset_id, file_id, file_name, file_type, size, folder_id, workspace_id, s3_url, s3_key, preview, created_at, updated_at`,
      [
        assetId,
        assetId,
        sanitized,
        file.mimetype,
        file.size,
        folderId || null,
        workspaceId,
        s3Result.s3Url,
        s3Result.s3Key,
        JSON.stringify([]), // Empty preview array initially
      ]
    );

    const asset = dbRowToCamelCase(insertResult.rows[0], assetColumnMap);

    res.status(200).json({
      success: true,
      message: 'Asset uploaded successfully',
      data: asset,
    });
  } catch (error: any) {
    console.error('Error uploading asset:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload asset',
      message: error.message,
    });
  }
};
