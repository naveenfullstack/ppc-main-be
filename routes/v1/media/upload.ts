import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';
import { assetColumnMap, dbRowToCamelCase } from '../../../shared/utils/dbColumnMapper';
import { uploadFileToS3, generateS3Key, sanitizeFileName, generateAssetId, getExtensionFromMimeType } from '../../../shared/utils/s3Utils';
import { isImageFile, convertToAVIF, generatePreviewData } from '../../../shared/utils/imageConverter';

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
    const isPrivate =
      String(req.body.isPrivate ?? 'false').toLowerCase() === 'true';

    const isReduced =
      String(req.body.reduce ?? 'false').toLowerCase() === 'true';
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
    const isImage = isImageFile(file.mimetype);

    // Handle image conversion and uploading
    if (isImage) {
      try {
        const conversionResult = await convertToAVIF(file.buffer);

        if (isReduced) {
          // Upload only compressed AVIF to workspace root
          const s3Key = generateS3Key(workspaceId, assetId, 'avif', false);
          const s3Result = await uploadFileToS3(conversionResult.compressedBuffer, s3Key, 'image/avif', {
            isPrivate: isPrivate === true,
            metadata: {
              assetid: assetId,
              filename: sanitized,
              filesize: conversionResult.compressedSize.toString(),
              filetype: 'image/avif',
              workspaceid: workspaceId,
              folderid: folderId || '',
              uploadedby: userId,
              uploadedat: new Date().toISOString(),
              private: isPrivate ? 'true' : 'false',
              isreduced: 'true',
            },
          });

          if (!s3Result.success) {
            console.error('S3 upload failed:', s3Result.error);
            res.status(500).json({
              success: false,
              error: 'Failed to upload compressed file to S3',
              message: s3Result.error,
            });
            return;
          }

          // Save to PostgreSQL (compressed only)
          const insertResult = await pool.query(
            `INSERT INTO ${tables.ASSETS} 
             (asset_id, file_id, file_name, file_type, size, folder_id, workspace_id, s3_url, s3_key, preview, created_at, updated_at, private) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW(), $11)
             RETURNING asset_id, file_id, file_name, file_type, size, folder_id, workspace_id, s3_url, s3_key, preview, created_at, updated_at, private`,
            [
              assetId,
              assetId,
              sanitized,
              'image/avif',
              conversionResult.compressedSize,
              folderId || null,
              workspaceId,
              s3Result.s3Url,
              s3Result.s3Key,
              JSON.stringify([]), // No preview for reduced
              isPrivate ? 'true' : 'false',
            ]
          );

          const asset = dbRowToCamelCase(insertResult.rows[0], assetColumnMap);

          res.status(200).json({
            success: true,
            message: 'Asset uploaded successfully (compressed)',
            data: asset,
          });
        } else {
          // Upload original to workspace root and preview to preview folder
          const originalS3Key = generateS3Key(workspaceId, assetId, fileExtension, false);
          const previewS3Key = generateS3Key(workspaceId, assetId, 'avif', true);

          // Upload original
          const originalS3Result = await uploadFileToS3(conversionResult.originalBuffer, originalS3Key, file.mimetype, {
            isPrivate: isPrivate === true,
            metadata: {
              assetid: assetId,
              filename: sanitized,
              filesize: conversionResult.originalSize.toString(),
              filetype: file.mimetype,
              workspaceid: workspaceId,
              folderid: folderId || '',
              uploadedby: userId,
              uploadedat: new Date().toISOString(),
              private: isPrivate ? 'true' : 'false',
              isreduced: 'false',
            },
          });

          if (!originalS3Result.success) {
            console.error('S3 original upload failed:', originalS3Result.error);
            res.status(500).json({
              success: false,
              error: 'Failed to upload original file to S3',
              message: originalS3Result.error,
            });
            return;
          }

          // Upload preview (compressed AVIF)
          const previewS3Result = await uploadFileToS3(conversionResult.compressedBuffer, previewS3Key, 'image/avif', {
            isPrivate: isPrivate === true,
            metadata: {
              assetid: `${assetId}-preview`,
              filename: `${sanitized}-preview`,
              filesize: conversionResult.compressedSize.toString(),
              filetype: 'image/avif',
              workspaceid: workspaceId,
              folderid: folderId || '',
              uploadedby: userId,
              uploadedat: new Date().toISOString(),
              private: isPrivate ? 'true' : 'false',
              ispreview: 'true',
            },
          });

          if (!previewS3Result.success) {
            console.error('S3 preview upload failed:', previewS3Result.error);
            res.status(500).json({
              success: false,
              error: 'Failed to upload preview file to S3',
              message: previewS3Result.error,
            });
            return;
          }

          // Create preview data object
          const previewData = generatePreviewData(
            previewS3Result.s3Url!,
            previewS3Result.s3Key!,
            conversionResult.compressedSize,
            assetId
          );

          // Save to PostgreSQL (with preview)
          const insertResult = await pool.query(
            `INSERT INTO ${tables.ASSETS} 
             (asset_id, file_id, file_name, file_type, size, folder_id, workspace_id, s3_url, s3_key, preview, created_at, updated_at, private) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW(), $11)
             RETURNING asset_id, file_id, file_name, file_type, size, folder_id, workspace_id, s3_url, s3_key, preview, created_at, updated_at, private`,
            [
              assetId,
              assetId,
              sanitized,
              file.mimetype,
              conversionResult.originalSize,
              folderId || null,
              workspaceId,
              originalS3Result.s3Url,
              originalS3Result.s3Key,
              JSON.stringify([previewData]), // Store preview with metadata
              isPrivate ? 'true' : 'false',
            ]
          );

          const asset = dbRowToCamelCase(insertResult.rows[0], assetColumnMap);

          res.status(200).json({
            success: true,
            message: 'Asset uploaded successfully with preview',
            data: asset,
          });
        }
      } catch (conversionError: any) {
        console.error('Image conversion error:', conversionError);
        res.status(500).json({
          success: false,
          error: 'Failed to convert image',
          message: conversionError.message,
        });
      }
    } else {
      // Non-image file: upload to workspace root
      const s3Key = generateS3Key(workspaceId, assetId, fileExtension, false);

      const s3Result = await uploadFileToS3(file.buffer, s3Key, file.mimetype, {
        isPrivate: isPrivate === true,
        metadata: {
          assetid: assetId,
          filename: sanitized,
          filesize: file.size.toString(),
          filetype: file.mimetype,
          workspaceid: workspaceId,
          folderid: folderId || '',
          uploadedby: userId,
          uploadedat: new Date().toISOString(),
          private: isPrivate ? 'true' : 'false',
        },
      });

      console.log('S3 Result:', s3Result);

      if (!s3Result.success) {
        console.error('S3 upload failed:', s3Result.error);
        res.status(500).json({
          success: false,
          error: 'Failed to upload file to S3',
          message: s3Result.error,
        });
        return;
      }

      // Save to PostgreSQL
      const insertResult = await pool.query(
        `INSERT INTO ${tables.ASSETS} 
         (asset_id, file_id, file_name, file_type, size, folder_id, workspace_id, s3_url, s3_key, preview, created_at, updated_at, private) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW(), $11)
         RETURNING asset_id, file_id, file_name, file_type, size, folder_id, workspace_id, s3_url, s3_key, preview, created_at, updated_at, private`,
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
          JSON.stringify([]), // No preview for non-image files
          isPrivate ? 'true' : 'false',
        ]
      );

      const asset = dbRowToCamelCase(insertResult.rows[0], assetColumnMap);

      res.status(200).json({
        success: true,
        message: 'Asset uploaded successfully',
        data: asset,
      });
    }
  } catch (error: any) {
    console.error('Error uploading asset:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload asset',
      message: error.message,
    });
  }
};
