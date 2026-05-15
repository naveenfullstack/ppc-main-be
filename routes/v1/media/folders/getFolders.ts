import { Request, Response } from 'express';
import { pool } from '../../../../shared/databases/client';
import { tables } from '../../../../shared/databases/tables';
import { folderColumnMap, dbRowsToCamelCase, dbRowToCamelCase } from '../../../../shared/utils/dbColumnMapper';

export const getFolders = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const workspaceId = req.params.workspace_id || req.params.workspaceId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        if (!workspaceId) {
            return res.status(400).json({
                success: false,
                error: 'workspaceId is required',
            });
        }

        // Fetch all folders for the workspace
        const result = await pool.query(
            `SELECT folder_id, folder_name, workspace_id, parent_folder_id, shared_urls, created_at, updated_at 
             FROM ${tables.FOLDERS} 
             WHERE workspace_id = $1 
             ORDER BY created_at DESC`,
            [workspaceId]
        );

        const camelCaseFolders = dbRowsToCamelCase(result.rows, folderColumnMap);

        return res.status(200).json({
            success: true,
            message: 'Folders retrieved successfully',
            folders: camelCaseFolders,
        });
    } catch (error: any) {
        console.error('Get Folders Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};
