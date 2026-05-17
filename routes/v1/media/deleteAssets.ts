import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';
import { tables } from '../../../shared/databases/tables';

interface DeleteAssetsInput {
  assetIds: string[];
  workspaceId: string;
}

export const deleteAssets = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized - userId not found',
      });
    }

    const input: DeleteAssetsInput = req.body;

    // Validate required fields
    if (!input.assetIds || !Array.isArray(input.assetIds) || input.assetIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'assetIds array is required and must not be empty',
      });
    }

    if (!input.workspaceId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'workspaceId is required',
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

    // Verify all assets belong to the workspace
    const assetsCheck = await pool.query(
      `SELECT asset_id FROM ${tables.ASSETS} WHERE asset_id = ANY($1) AND workspace_id = $2`,
      [input.assetIds, input.workspaceId]
    );

    if (assetsCheck.rows.length !== input.assetIds.length) {
      return res.status(404).json({
        success: false,
        error: 'Some assets not found',
        message: 'One or more assets do not exist in the specified workspace',
      });
    }

    // Delete assets
    const result = await pool.query(
      `DELETE FROM ${tables.ASSETS} WHERE asset_id = ANY($1) AND workspace_id = $2
       RETURNING asset_id`,
      [input.assetIds, input.workspaceId]
    );

    if (result.rows.length === 0) {
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: 'Failed to delete assets',
      });
    }

    const deletedIds = result.rows.map((row) => row.asset_id);

    return res.status(200).json({
      success: true,
      message: `${deletedIds.length} asset(s) deleted successfully`,
      data: {
        deletedCount: deletedIds.length,
        deletedIds,
      },
    });
  } catch (error) {
    console.error('[Media API] Delete assets error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Failed to delete assets',
    });
  }
};
