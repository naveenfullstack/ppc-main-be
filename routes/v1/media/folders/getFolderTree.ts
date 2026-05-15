import { Request, Response } from 'express';
import { pool } from '../../../../shared/databases/client';
import { tables } from '../../../../shared/databases/tables';
import { folderColumnMap, dbRowsToCamelCase } from '../../../../shared/utils/dbColumnMapper';

interface FolderTree {
    folderId: string;
    folderName: string;
    workspaceId: string;
    parentFolderId?: string | null;
    sharedUrls?: string[];
    createdAt: string;
    updatedAt: string;
    children?: FolderTree[];
}

// Helper function to build nested folder tree
const buildFolderTree = (folders: FolderTree[], parentId?: string | null): FolderTree[] => {
    const tree: FolderTree[] = [];

    folders.forEach((folder) => {
        // Root folders (no parentFolderId) or folders matching parentId
        if ((!folder.parentFolderId && !parentId) || folder.parentFolderId === parentId) {
            const folderWithChildren = { ...folder };
            const children = buildFolderTree(folders, folder.folderId);

            if (children.length > 0) {
                folderWithChildren.children = children;
            }

            tree.push(folderWithChildren);
        }
    });

    return tree;
};

export const getFolderTree = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).userId;
        const workspaceId = req.query.workspaceId || req.params.workspaceId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - userId not found',
            });
        }

        if (!workspaceId) {
            return res.status(400).json({
                success: false,
                error: 'workspaceId query parameter is required',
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

        const allFolders = dbRowsToCamelCase(result.rows, folderColumnMap) as FolderTree[];

        // Build complete tree from root
        const tree = buildFolderTree(allFolders);

        return res.status(200).json({
            success: true,
            message: 'Folder tree retrieved successfully',
            tree,
            totalFolders: allFolders.length,
        });
    } catch (error: any) {
        console.error('Get Folder Tree Error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error',
            message: error.message,
        });
    }
};
