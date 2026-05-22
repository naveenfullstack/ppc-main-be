import { Request, Response } from "express";
import { pool } from "../../../shared/databases/client";
import { tables } from "../../../shared/databases/tables";
import { deleteFileFromS3 } from "../../../shared/utils/s3Utils";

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
        error: "Unauthorized - userId not found",
      });
    }

    const input: DeleteAssetsInput = req.body;

    // Validate required fields
    if (
      !input.assetIds ||
      !Array.isArray(input.assetIds) ||
      input.assetIds.length === 0
    ) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields",
        message: "assetIds array is required and must not be empty",
      });
    }

    if (!input.workspaceId) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields",
        message: "workspaceId is required",
      });
    }

    // Verify workspace exists
    const workspaceCheck = await pool.query(
      "SELECT workspace_id FROM workspaces WHERE workspace_id = $1",
      [input.workspaceId],
    );

    if (workspaceCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: "Workspace not found",
        message: "The specified workspaceId does not exist",
      });
    }

    // Verify all assets belong to the workspace and load S3 data
    const assetsResult = await pool.query(
      `SELECT asset_id, s3_key, preview, private FROM ${tables.ASSETS} WHERE asset_id = ANY($1) AND workspace_id = $2`,
      [input.assetIds, input.workspaceId],
    );

    if (assetsResult.rows.length !== input.assetIds.length) {
      return res.status(404).json({
        success: false,
        error: "Some assets not found",
        message: "One or more assets do not exist in the specified workspace",
      });
    }

    const assetsToDelete = assetsResult.rows;

    // Delete S3 files first
    for (const asset of assetsToDelete) {
      const isPrivate =
        asset.private === true ||
        String(asset.private).toLowerCase() === "true";

      if (asset.s3_key) {
        const deleteResult = await deleteFileFromS3(asset.s3_key, isPrivate);
        if (!deleteResult.success) {
          return res.status(500).json({
            success: false,
            error: "Failed to delete asset from S3",
            message: deleteResult.error,
          });
        }
      }

      const previewData = asset.preview;
      let previewItems: any[] = [];
      if (Array.isArray(previewData)) {
        previewItems = previewData;
      } else if (typeof previewData === "string" && previewData.length > 0) {
        try {
          previewItems = JSON.parse(previewData);
        } catch (parseError) {
          console.warn(
            "Could not parse preview JSON for asset",
            asset.asset_id,
            parseError,
          );
          previewItems = [];
        }
      }

      for (const previewItem of previewItems) {
        if (previewItem?.s3Key) {
          const deletePreviewResult = await deleteFileFromS3(
            previewItem.s3Key,
            isPrivate,
          );
          if (!deletePreviewResult.success) {
            return res.status(500).json({
              success: false,
              error: "Failed to delete asset preview from S3",
              message: deletePreviewResult.error,
            });
          }
        }
      }
    }

    const deleteResult = await pool.query(
      `DELETE FROM ${tables.ASSETS} WHERE asset_id = ANY($1) AND workspace_id = $2
       RETURNING asset_id`,
      [input.assetIds, input.workspaceId],
    );

    if (deleteResult.rows.length === 0) {
      return res.status(500).json({
        success: false,
        error: "Internal server error",
        message: "Failed to delete assets",
      });
    }

    const deletedIds = deleteResult.rows.map((row: any) => row.asset_id);

    return res.status(200).json({
      success: true,
      message: `${deletedIds.length} asset(s) deleted successfully`,
      data: {
        deletedCount: deletedIds.length,
        deletedIds,
      },
    });
  } catch (error) {
    console.error("[Media API] Delete assets error:", error);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
      message:
        error instanceof Error ? error.message : "Failed to delete assets",
    });
  }
};
