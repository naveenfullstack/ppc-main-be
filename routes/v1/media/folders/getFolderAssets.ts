import { Request, Response } from "express";
import { pool } from "../../../../shared/databases/client";
import { tables } from "../../../../shared/databases/tables";
import {
  assetColumnMap,
  dbRowsToCamelCase,
} from "../../../../shared/utils/dbColumnMapper";

export const getFolderAssets = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const userId = (req as any).userId;
    const folderId = (req.query.folder_id || req.query.folderId) as string;
    const workspaceId = (req.query.workspace_id ||
      req.query.workspaceId) as string;
    const limit = req.query.limit
      ? Math.min(parseInt(req.query.limit as string, 10), 100)
      : 50;
    const page = req.query.page
      ? Math.max(parseInt(req.query.page as string, 10), 1)
      : 1;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: "Unauthorized - userId not found",
      });
      return;
    }

    if (!folderId) {
      res.status(400).json({
        success: false,
        error: "folderId query parameter is required",
      });
      return;
    }

    if (!workspaceId) {
      res.status(400).json({
        success: false,
        error: "workspaceId query parameter is required",
      });
      return;
    }

    // Calculate pagination
    const offset = (page - 1) * limit;

    // Fetch total count of assets for the folder and workspace
    const countResult = await pool.query(
      `SELECT COUNT(*) as total 
       FROM ${tables.ASSETS} 
       WHERE folder_id = $1 AND workspace_id = $2`,
      [folderId, workspaceId],
    );

    const totalItems = parseInt(countResult.rows[0]?.total || "0", 10);
    const totalPages = Math.ceil(totalItems / limit);
    const hasMore = page < totalPages;

    // Fetch assets for the specific page
    const result = await pool.query(
      `SELECT asset_id, file_id, file_name, file_type, size, folder_id, workspace_id, s3_url, s3_key, preview, created_at, updated_at, private
       FROM ${tables.ASSETS} 
       WHERE folder_id = $1 AND workspace_id = $2 
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [folderId, workspaceId, limit, offset],
    );

    // Calculate storage statistics from all items
    const statsResult = await pool.query(
      `SELECT 
        SUM(size) as total_storage,
        SUM(CASE WHEN file_type LIKE 'image/%' THEN size ELSE 0 END) as total_images,
        SUM(CASE WHEN file_type LIKE 'video/%' THEN size ELSE 0 END) as total_videos,
        SUM(CASE WHEN file_type NOT LIKE 'image/%' AND file_type NOT LIKE 'video/%' THEN size ELSE 0 END) as total_documents
       FROM ${tables.ASSETS} 
       WHERE folder_id = $1 AND workspace_id = $2`,
      [folderId, workspaceId],
    );

    const stats = statsResult.rows[0] || {};
    const camelCaseAssets = dbRowsToCamelCase(result.rows, assetColumnMap).map(
      (asset: any) => ({
        ...asset,
        s3_key: asset.s3Key,
        private: asset.private,
        isPrivate: asset.private !== undefined ? Boolean(asset.private) : null,
      }),
    );

    res.status(200).json({
      success: true,
      message: "Assets retrieved successfully",
      items: camelCaseAssets,
      page,
      limit,
      totalItems,
      totalPages,
      hasMore,
      totalStorage: parseInt(stats.total_storage || "0", 10),
      totalImages: parseInt(stats.total_images || "0", 10),
      totalVideos: parseInt(stats.total_videos || "0", 10),
      totalDocuments: parseInt(stats.total_documents || "0", 10),
    });
  } catch (error: any) {
    console.error("Error getting folder assets:", error);
    res.status(500).json({
      success: false,
      error: "Failed to get folder assets",
      message: error.message,
    });
  }
};
