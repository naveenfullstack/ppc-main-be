import { Request, Response } from 'express';
import { pool } from '../../../../shared/databases/client';
import { tables } from '../../../../shared/databases/tables';
import { folderColumnMap, dbRowToCamelCase } from '../../../../shared/utils/dbColumnMapper';
import { v4 as uuidv4 } from 'uuid';

interface CreateFolderBody {
    folderName: string;
    workspaceId: string;
    parentFolderId?: number | null;
}

export const createFolder = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const { folderName, workspaceId, parentFolderId = null }: CreateFolderBody = req.body;

        // Validate required fields
        if (!folderName || !workspaceId) {
            return res.status(400).json({
                success: false,
                error: 'folderName and workspaceId are required',
            });
        }

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        // Generate UUID for folder_id
        const folderId = uuidv4();

        // Insert folder into database
        const result = await pool.query(
            `INSERT INTO ${tables.FOLDERS} (folder_id, folder_name, workspace_id, parent_folder_id, created_at, updated_at)
             VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
             RETURNING folder_id, folder_name, workspace_id, parent_folder_id, created_at, updated_at`,
            [folderId, folderName, workspaceId, parentFolderId]
        );

        const folder = result.rows[0];
        const camelCaseFolder = dbRowToCamelCase(folder, folderColumnMap);

        return res.status(201).json({
            success: true,
            message: 'Folder created successfully',
            data: camelCaseFolder,
        });
    } catch (error: any) {
        console.error('Create Folder Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};
