import { Request, Response } from 'express';
import { pool } from '../../../../shared/databases/client';
import { tables } from '../../../../shared/databases/tables';
import { folderColumnMap, dbRowToCamelCase } from '../../../../shared/utils/dbColumnMapper';

interface UpdateFolderBody {
    folderName?: string;
    parentFolderId?: number | null;
    sharedUrls?: string[];
}

export const updateFolder = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const folderId = req.params.folder_id || req.params.folderId;
        const { folderName, parentFolderId, sharedUrls }: UpdateFolderBody = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        if (!folderId) {
            return res.status(400).json({
                success: false,
                error: 'folderId is required',
            });
        }

        // Check if folder exists
        const folderCheck = await pool.query(
            `SELECT folder_id FROM ${tables.FOLDERS} WHERE folder_id = $1`,
            [folderId]
        );

        if (folderCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Folder not found',
            });
        }

        // Build update query dynamically
        const updates: string[] = ['updated_at = CURRENT_TIMESTAMP'];
        const values: any[] = [];
        let paramCount = 1;

        if (folderName !== undefined) {
            updates.push(`folder_name = $${paramCount}`);
            values.push(folderName);
            paramCount++;
        }

        if (parentFolderId !== undefined) {
            updates.push(`parent_folder_id = $${paramCount}`);
            values.push(parentFolderId);
            paramCount++;
        }

        if (sharedUrls !== undefined) {
            updates.push(`shared_urls = $${paramCount}`);
            values.push(sharedUrls.length > 0 ? sharedUrls : null);
            paramCount++;
        }

        if (updates.length === 1) {
            // Only updated_at would be updated
            return res.status(400).json({
                success: false,
                error: 'No fields to update',
            });
        }

        values.push(folderId);

        // Update folder
        const result = await pool.query(
            `UPDATE ${tables.FOLDERS} 
             SET ${updates.join(', ')}
             WHERE folder_id = $${paramCount}
             RETURNING folder_id, folder_name, workspace_id, parent_folder_id, shared_urls, created_at, updated_at`,
            values
        );

        const updatedFolder = result.rows[0];
        const camelCaseFolder = dbRowToCamelCase(updatedFolder, folderColumnMap);

        return res.status(200).json({
            success: true,
            message: 'Folder updated successfully',
            data: camelCaseFolder,
        });
    } catch (error: any) {
        console.error('Update Folder Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};
