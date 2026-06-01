import { Request, Response } from "express";
import { pool } from "../../../../shared/databases/client";

export const updateCategoryName = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    // Accept category id via params or body
    const categoryId = (req.params && (req.params as any).categoryId) || req.body.categoryId;
    const { workspaceId, name } = req.body;

    if (!categoryId || typeof categoryId !== "string") {
      return res.status(400).json({ success: false, error: "categoryId is required and must be a string" });
    }

    if (!workspaceId || typeof workspaceId !== "string") {
      return res.status(400).json({ success: false, error: "workspaceId is required and must be a string" });
    }

    if (!name || typeof name !== "string") {
      return res.status(400).json({ success: false, error: "name is required and must be a string" });
    }

    const now = new Date();

    const updateQuery = `
      UPDATE categories
      SET name = $1, updated_at = $2
      WHERE category_id = $3 AND workspace_id = $4
      RETURNING *
    `;

    const values = [name, now, categoryId, workspaceId];

    const result = await pool.query(updateQuery, values);

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, error: "Category not found" });
    }

    return res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error("Error updating category name:", error);
    return res.status(500).json({ success: false, error: "Internal Server Error" });
  }
};

export default updateCategoryName;
