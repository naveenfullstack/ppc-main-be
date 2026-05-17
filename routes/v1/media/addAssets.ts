import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';
import { assetColumnMap, dbRowToCamelCase } from '../../../shared/utils/dbColumnMapper';

interface PreviewItem {
  s3Url: string;
  s3Key: string;
  size: number;
  fileType: string;
  assetId: string;
}

interface AddAssetInput {
  workspaceId: string;
  fileName: string;
  fileType: string;
  size: number;
  private?: boolean;
  s3Url?: string;
  s3Key?: string;
  folderId?: string;
  preview?: PreviewItem[];
}

export const addAssets = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized - userId not found',
      });
    }

    const input: AddAssetInput = req.body;

    // Validate required fields
    if (!input.workspaceId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'workspaceId is required',
      });
    }

    if (!input.fileName) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'fileName is required',
      });
    }

    if (!input.fileType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'fileType is required',
      });
    }

    if (input.size === undefined || input.size === null) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'size is required',
      });
    }

    // Verify workspace exists
    const workspaceCheck = await pool.query(
      'SELECT workspace_id FROM workspaces WHERE workspace_id = $1',
      [input.workspaceId]
    );

    if (workspaceCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found',
        message: 'The specified workspaceId does not exist',
      });
    }

    // verify folderID
     const folderCheck = await pool.query(
      'SELECT folder_id FROM folders WHERE folder_id = $1 AND workspace_id = $2',
      [input.folderId, input.workspaceId]
    );

    if (input.folderId && folderCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Folder not found',
        message: 'The specified folderId does not exist in the given workspace',
      });
    }

    // Create asset entry
    const assetId = uuidv4();
    const fileId = uuidv4();
    const timestamp = new Date().toISOString();

    const result = await pool.query(
      `INSERT INTO ${tables.ASSETS} 
       (asset_id, file_id, file_name, file_type, size, workspace_id, folder_id, s3_url, s3_key, preview, private, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING asset_id, file_id, file_name, file_type, size, workspace_id, folder_id, s3_url, s3_key, preview, private, created_at, updated_at`,
      [
        assetId,
        fileId,
        input.fileName,
        input.fileType,
        input.size,
        input.workspaceId,
        input.folderId || null,
        input.s3Url || null,
        input.s3Key || null,
        input.preview ? JSON.stringify(input.preview) : null,
        input.private || false,
        timestamp,
        timestamp,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: 'Failed to create asset',
      });
    }

    const asset = dbRowToCamelCase(result.rows[0], assetColumnMap);
    const assetWithS3Key = {
      ...asset,
      s3_key: asset.s3Key,
    };

    return res.status(201).json({
      success: true,
      message: 'Asset added successfully',
      data: assetWithS3Key,
    });
  } catch (error) {
    console.error('[Media API] Add asset error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Failed to add asset',
    });
  }
};
