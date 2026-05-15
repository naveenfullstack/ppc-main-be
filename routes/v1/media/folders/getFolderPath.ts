import { Request, Response } from 'express';
import { pool } from '../../../../shared/databases/client';
import { tables } from '../../../../shared/databases/tables';
import { folderColumnMap, dbRowToCamelCase } from '../../../../shared/utils/dbColumnMapper';

interface FolderPathItem {
  folderId: string;
  folderName: string;
  parentFolderId?: string | null;
  workspaceId?: string;
  createdAt?: string;
  updatedAt?: string;
  sharedUrls?: string[];
  [key: string]: any;
}

// Helper function to get the full path of a folder recursively
const getFolderPathRecursive = async (
  folderId: string,
  path: FolderPathItem[] = []
): Promise<FolderPathItem[]> => {
  const result = await pool.query(
    `SELECT folder_id, folder_name, parent_folder_id, workspace_id, shared_urls, created_at, updated_at 
     FROM ${tables.FOLDERS} 
     WHERE folder_id = $1`,
    [folderId]
  );

  if (result.rows.length === 0) {
    return path;
  }

  const folder = dbRowToCamelCase(result.rows[0], folderColumnMap) as FolderPathItem;
  path.unshift(folder);

  // If has parent, recursively get parent path
  if (folder.parentFolderId) {
    return getFolderPathRecursive(folder.parentFolderId, path);
  }

  return path;
};

export const getFolderPath = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = (req as any).userId;
    const folderId = (req.params.folder_id || req.params.folderId) as string;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized - userId not found',
      });
      return;
    }

    if (!folderId) {
      res.status(400).json({
        success: false,
        error: 'folderId parameter is required',
      });
      return;
    }

    const path = await getFolderPathRecursive(folderId);

    if (path.length === 0) {
      res.status(404).json({
        success: false,
        error: 'Folder not found',
      });
      return;
    }

    const pathString = path.map(f => f.folderName).join(' > ');

    res.status(200).json({
      success: true,
      message: 'Folder path retrieved successfully',
      path,
      pathString,
    });
  } catch (error: any) {
    console.error('Error getting folder path:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get folder path',
      message: error.message,
    });
  }
};
