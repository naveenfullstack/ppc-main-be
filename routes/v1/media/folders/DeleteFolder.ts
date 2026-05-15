import { Request, Response } from 'express';
import { pool } from '../../../../shared/databases/client';
import { tables } from '../../../../shared/databases/tables';

export const deleteFolder = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const folderId = req.params.folder_id || req.params.folderId;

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

        // Delete folder
        await pool.query(
            `DELETE FROM ${tables.FOLDERS} WHERE folder_id = $1`,
            [folderId]
        );

        return res.status(200).json({
            success: true,
            message: 'Folder deleted successfully',
        });
    } catch (error: any) {
        console.error('Delete Folder Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};
