import { Request, Response } from 'express';
import { pool } from '../../../shared/databases/client';

export const getAssetsByFolder = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { folderId, workspaceId, limit = 50, page = 1 } = req.query;

    // Validate required parameters
    if (!folderId) {
      res.status(400).json({
        error: 'folderId query parameter is required',
      });
      return;
    }

    if (!workspaceId) {
      res.status(400).json({
        error: 'workspaceId query parameter is required',
      });
      return;
    }

    // Validate folder exists and belongs to workspace
    const folderCheck = await pool.query(
      'SELECT folder_id FROM folders WHERE folder_id = $1 AND workspace_id = $2',
      [folderId, workspaceId]
    );

    if (folderCheck.rows.length === 0) {
      res.status(404).json({
        error: 'Folder not found',
      });
      return;
    }

    // Parse pagination parameters
    const pageLimit = Math.min(parseInt(limit as string, 10) || 50, 100);
    const pageNumber = Math.max(parseInt(page as string, 10) || 1, 1);
    const offset = (pageNumber - 1) * pageLimit;

    // Get total count of assets in this folder
    const countQuery = `
      SELECT COUNT(*) as total
      FROM assets
      WHERE workspace_id = $1 AND folder_id = $2
    `;
    const countResult = await pool.query(countQuery, [workspaceId, folderId]);
    const totalItems = parseInt(countResult.rows[0].total, 10);

    // Calculate statistics for all items in the folder
    const statsQuery = `
      SELECT 
        SUM(CAST(size AS BIGINT)) as total_storage,
        SUM(CASE WHEN file_type LIKE 'image/%' THEN CAST(size AS BIGINT) ELSE 0 END) as total_images,
        SUM(CASE WHEN file_type LIKE 'video/%' THEN CAST(size AS BIGINT) ELSE 0 END) as total_videos,
        SUM(CASE WHEN file_type NOT LIKE 'image/%' AND file_type NOT LIKE 'video/%' THEN CAST(size AS BIGINT) ELSE 0 END) as total_documents
      FROM assets
      WHERE workspace_id = $1 AND folder_id = $2
    `;

    const statsResult = await pool.query(statsQuery, [workspaceId, folderId]);
    const stats = statsResult.rows[0];

    // Get paginated assets sorted by created_at (newest first)
    const assetsQuery = `
      SELECT 
        asset_id,
        file_name,
        file_type,
        size,
        s3_url,
        s3_key,
        folder_id,
        private,
        preview,
        created_at,
        updated_at
      FROM assets
      WHERE workspace_id = $1 AND folder_id = $2
      ORDER BY created_at DESC
      LIMIT $3 OFFSET $4
    `;

    const assets = await pool.query(assetsQuery, [
      workspaceId,
      folderId,
      pageLimit,
      offset,
    ]);

    const totalPages = Math.ceil(totalItems / pageLimit);
    const hasMore = pageNumber < totalPages;

    res.status(200).json({
      items: assets.rows,
      page: pageNumber,
      limit: pageLimit,
      totalItems,
      totalPages,
      hasMore,
      totalStorage: parseInt(stats.total_storage || '0', 10),
      totalImages: parseInt(stats.total_images || '0', 10),
      totalVideos: parseInt(stats.total_videos || '0', 10),
      totalDocuments: parseInt(stats.total_documents || '0', 10),
    });
  } catch (error) {
    console.error('Error fetching assets by folder:', error);
    res.status(500).json({
      error: 'Failed to fetch assets',
    });
  }
};
